// Testes automáticos de regras e modelos (sem WebGL). Uso: node tools/tests.mjs [filtro]
import { deepStrictEqual } from 'node:assert';
import { buildMap } from '../src/world/map.js';
import { NavMesh } from '../src/world/nav.js';
import { Sim } from '../src/sim/match.js';
import { damage, addStatus } from '../src/sim/combat.js';
import { mitigation, RESPAWN, WEAR, wearOf, ECON, RANK_LEVELS, STACK, softCap, NODES, CATCHUP, WAVE, SHARD, CRATE_GOLD } from '../src/data/config.js';
import { DIFFS, rivalLevel } from '../src/data/ai.js';
import { LANES } from '../src/world/terrain.js';
import { AGENTS, AGENT } from '../src/data/agents.js';
import { skinsFor, equippedSkin, equipSkin } from '../src/data/skins.js';
import { View } from '../src/render/view.js';
import { T as Three } from '../src/render/gfx.js';
import { charGeo, B, L, PARENT, REST } from '../src/render/characters.js';
import { ITEMS } from '../src/data/items.js';
import { presets, outcome, nextBuy, encode, decode, phases, plan, copyBuild, choose, current, mine, has } from '../src/data/builds.js';
import { ITEM, itemCost, SLOTS, canEquip } from '../src/data/items.js';
import { Music } from '../src/audio/music.js';
import { THEMES } from '../src/audio/score.js';
import { INS, DRUM } from '../src/audio/instruments.js';
import { draft, groupOf, NEED, createBrain, createMind, buildRoster } from '../src/ai/index.js';

const map = buildMap(), world = { map, nav: new NavMesh(map) }, T = []; const test = (n, f) => T.push([n, f]); const ok = (c, m) => { if (!c) throw new Error(m); }, near = (a, b, e, m) => ok(Math.abs(a - b) <= e, `${m}: esperado ${b}±${e}, obtido ${(+a).toFixed(3)}`);
const DT = 1 / 60, run = (s, t, fn) => { for (let i = 0, n = Math.round(t / DT); i < n; i++) { if (fn) fn(i); s.tick(DT); } };
// Área plana e aberta para os ensaios
const FLAT = (() => { for (let x = -40; x < 200; x += 6) for (let z = 40; z < 130; z += 6) { let good = true; const h0 = map.terrain.height(x, z); for (let i = -22; i <= 22 && good; i += 4) for (let j = -6; j <= 6 && good; j += 4) { const o = {}; map.col.ground(x + i, z + j, h0 + 2, .6, .3, o); if (Math.abs(o.h - h0) > .5) good = false; } if (good && map.col.los(x - 21, h0 + 1.2, z, x + 21, h0 + 1.2, z) && map.col.los(x, h0 + 1.2, z - 6, x, h0 + 1.2, z + 6)) return { x, z, h: h0 }; } throw new Error('sem área plana'); })();
// Coloca agentes em linha: o primeiro em x=0 olhando para +x
export function arena(list, o = {}) {
  const roster = list.map((q, i) => ({ team: q.team ?? (i ? 1 : 0), agent: q.id, name: q.id, human: true })), s = new Sim(world, { seed: o.seed || 5, roster, headless: false }); s.nextWave = 1e9; s.mapEvents.next = 1e9; s.train.next = 1e9; for (const st of s.structs) st.alive = !!o.structs && st.alive; s.units = s.units.filter(u => u.kind !== 'structure' || o.structs); for (const c of s.camps) c.next = 1e9; s.bosses.colosso.next = s.bosses.serpente.next = 1e9;
  s.agents.forEach((a, i) => { const q = list[i], x = FLAT.x + (q.x ?? i * 10) - (o.off ?? 10), z = FLAT.z + (q.z || 0), g = {}; map.col.ground(x, z, FLAT.h + 2, .6, .3, g); Object.assign(a, { x, z, y: g.h, vx: 0, vy: 0, vz: 0, yaw: q.yaw ?? (i ? Math.PI / 2 : -Math.PI / 2), pitch: 0 }); if (q.rank) a.abilities.forEach((b, k) => { b.rank = k === 3 ? 1 : q.rank; }); }); s.rebuildHash(); return s;
}
const near2 = (a, b) => Math.abs(a - b) < .1;
const face = (a, u, dy = 1.1) => { for (let i = 0; i < 3; i++) { const ox = a.x + Math.cos(a.yaw) * .22, oz = a.z - Math.sin(a.yaw) * .22, dx = u.x - ox, dz = u.z - oz; a.yaw = Math.atan2(-dx, -dz); a.pitch = Math.atan2(u.y + dy - a.y - 1.5, Math.hypot(dx, dz)); } }; const ev = (s, t) => s.events.filter(e => e.t === t);

test('Mitigação com retornos decrescentes 100/(100+R)', () => { near(mitigation(0), 1, 1e-6, 'sem defesa'); near(mitigation(100), .5, 1e-6, '100 de defesa'); near(mitigation(50), 2 / 3, 1e-6, '50'); ok(mitigation(400) >= .2 - 1e-9, 'nunca zera'); });
test('Fortificações só cedem no fim da partida, com teto', () => { ok(wearOf(0) === 1 && wearOf(WEAR.from) === 1, 'antes do desgaste'); ok(wearOf(WEAR.from + 600) > 1.5, 'dez minutos depois'); ok(wearOf(1e5) === 1 + WEAR.max, 'teto'); });
test('Renascimento cresce de ~10 s até 60–70 s', () => { ok(RESPAWN(1, 0) >= 9 && RESPAWN(1, 0) <= 11, 'início'); ok(RESPAWN(25, 2100) >= 60 && RESPAWN(30, 3000) <= 70, 'final'); let p = 0; for (let t = 0; t < 2400; t += 60) { const v = RESPAWN(10, t); ok(v >= p, 'monotônica'); p = v; } });
test('17 agentes completos e distintos', () => { ok(AGENTS.length === 17, `são ${AGENTS.length}`); ok(new Set(AGENTS.map(a => a.id)).size === 17, 'ids únicos'); for (const a of AGENTS) { ok(a.abilities.length === 4 && a.passive && a.bio && a.pers && a.rate.length === 5, a.id); for (const c of [...a.syn, ...a.counter]) ok(AGENT[c], `${a.id} cita ${c}`); } });
test('Loja com 45+ itens válidos', () => { ok(ITEMS.length >= 45, ITEMS.length); for (const i of ITEMS) ok(i.cost > 0 && i.name && i.stats, i.id); });
test('Draft: toda equipe tem tanque, suporte e dano', () => { for (const h of [null, ...AGENTS.map(a => a.id)]) for (let s = 0; s < 40; s++) { const d = draft({ seed: s * 77 + 3, human: h, humanTeam: s % 2 }); ok(new Set([...d.T[0], ...d.T[1]]).size === 12, 'distintos'); for (const t of d.T) for (const g of NEED) ok(t.some(i => groupOf(i) === g), `${h} sem ${g}`); } });
// ---------- Kdoze ----------
const kd = AGENT.kdoze, [SG, RP, ZR, DM] = kd.abilities;
test('Kdoze: 12 fragmentos, 6 cartuchos e recarga por cartucho', () => {
  const s = arena([{ id: 'kdoze' }, { id: 'atlas', x: 4 }]), [k, u] = s.agents; face(k, u); const h0 = u.hp; k.input.fire = true; s.tick(DT); k.input.fire = false; const hits = ev(s, 'hit').filter(e => e.u === u).length; ok(kd.weapon.pellets === 12, 'pelotas'); ok(hits >= 9 && hits <= 12, `acertos de perto ${hits}`); ok(u.hp < h0, 'causou dano'); ok(k.ammo === 5, 'gasta 1'); run(s, 1); k.ammo = 2; k.input.reload = true; run(s, .49); ok(k.ammo === 3, `um cartucho em 0,45 s (${k.ammo})`); k.input.fire = true; run(s, .05); k.input.fire = false; ok(k.ammo === 2 && k.reloadT === 0, 'disparo interrompe a recarga'); run(s, 1); k.ammo = 0; run(s, .45 * 6 + .1); ok(k.ammo === 6, `cheia em 2,7 s (${k.ammo})`); });
test('Kdoze: queda de dano a partir de 8 m e limite de 28 m', () => { const D = []; for (const x of [6, 18, 27, 32]) { const s = arena([{ id: 'kdoze' }, { id: 'atlas', x }]), [k, u] = s.agents; let t = 0; k.weapon.spread = k.weapon.aimSpread = .01; k.weapon.moveSpread = 0; face(k, u); const h = u.hp; k.input.fire = true; s.tick(DT); t = h - u.hp; D.push(t); } ok(D[0] > D[1] * 1.5 && D[1] > D[2] && D[2] > 0, D.map(v => v.toFixed(0)).join('/')); ok(D[3] === 0, 'nada além de 28 m'); });
test('Singularidade: prepara 0,7 s, puxa no máximo 2,5 m e respeita paredes', () => {
  const s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 12, z: 0 }]), [k, u] = s.agents; const x0 = u.x; k.input.cast = 0; const cx = u.x - 4; face(k, { x: cx, y: u.y, z: u.z }, .05); s.tick(DT); const S = k.sing; ok(S, 'formou'); run(s, .5); near(u.x, x0, .02, 'nada antes da hora'); const h = u.hp; run(s, .3); ok(u.hp < h, 'dano'); run(s, .5); const m = x0 - u.x; ok(m > 1.2 && m < 3.1, `puxou ${m.toFixed(2)} m`); ok(k.warp > s.time - 1, 'carregou o Passo Impossível'); near(k.abilities[0].cd, 13 - 1.3, .3, 'recarga');
  const s2 = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 12 }]), [k2, u2] = s2.agents, wall = { type: 0, x: u2.x - 1.2, z: u2.z, hx: .2, hz: 4, y0: u2.y - 1, y1: u2.y + .9, c: 1, s: 0, yaw: 0, r: 4, dyn: true, mat: 'stone' }; map.col.dyn.push(wall); s2.tick(DT); k2.input.cast = 0; k2.input.castAim = { x: u2.x - 3, y: u2.y + 3, z: u2.z, dx: 0, dy: -1, dz: 0 }; run(s2, 1.4); ok(u2.x > wall.x + .2, 'não atravessou a parede'); map.col.dyn.length = 0; });
test('Ruptura: empurra ~3,5 m e lança Kdoze ~4 m no sentido oposto', () => { const s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 4 }], { off: 0 }), [k, u] = s.agents; s.tick(DT); face(k, u); const kx = k.x, ux = u.x, h = u.hp; k.input.cast = 1; run(s, .9); ok(u.hp < h, 'dano'); near(u.x - ux, 3.9, 1.0, 'repulsão'); near(kx - k.x, 4.4, 1.3, 'impulso próprio'); });
test('Ruptura no chão: salto de ~4 m', () => { const s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 30 }]), [k] = s.agents; s.tick(DT); k.pitch = -1.5; const y0 = k.y; let top = 0; k.input.cast = 1; run(s, 1.6, () => { k.pitch = -1.5; top = Math.max(top, k.y - y0); }); near(top, 4, .5, 'altura'); });
test('Paradoxo Violeta: consome 1 e 2, avisa, atravessa com −25% e não fere estruturas', () => {
  const s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 12 }, { id: 'vera', x: 17 }, { id: 'elias', x: 22 }]), [k, a, b, c] = s.agents; for (const u of [a, b, c]) { u.armor = u.spirit = 0; } s.tick(DT); face(k, a); k.input.cast = 0; s.tick(DT); run(s, .3); k.input.cast = 1; s.tick(DT); ok(k.fuse, 'fundiu'); const L = s.hazards.find(h => h.shape === 'lane'); ok(L && L.len > 20, 'trajetória visível'); const H = [a, b, c].map(u => u.hp); run(s, .6); ok(a.hp === H[0], 'nada durante a preparação'); run(s, 1.1); const D = [a, b, c].map((u, i) => H[i] - u.hp); near(D[1] / D[0], .75, .03, '2º agente'); near(D[2] / D[1], .75, .03, '3º agente'); near(D[0], RP.fuse.dmg[0], 3, 'dano base'); ok(k.abilities[0].cd > 5 && k.abilities[1].cd > 5, 'gastou as duas'); });
test('Paradoxo Violeta é barrado por paredes e cancelado por atordoamento', () => { for (const m of ['parede', 'atordoar']) { const s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 14 }]), [k, u] = s.agents; if (m === 'parede') map.col.dyn.push({ type: 0, x: u.x - 3, z: u.z, hx: .3, hz: 5, y0: u.y - 1, y1: u.y + 6, c: 1, s: 0, yaw: 0, r: 5, dyn: true, mat: 'stone' }); s.tick(DT); face(k, u); k.input.cast = 0; k.input.castAim = { x: k.x + 3, y: k.y + 3, z: k.z, dx: 0, dy: -1, dz: 0 }; s.tick(DT); k.input.cast = 1; s.tick(DT); if (m === 'atordoar') addStatus(s, k, 'stun', .4, 1, u); const h = u.hp; run(s, 1.8); ok(u.hp >= h, `${m}: passou dano`); map.col.dyn.length = 0; } });
test('Paradoxo Violeta não fere estruturas', () => { const s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 30 }], { structs: true }), [k] = s.agents, t = s.structs.find(q => q.team === 1 && q.kind2 === 'sentinel' && q.lane === 'bot'); k.x = t.x - 9; k.z = t.z; const g = {}; map.col.ground(k.x, k.z, t.y + 3, .6, .3, g); k.y = g.h; k.maxHp = k.hp = 9999; t.pressed = true; s.tick(DT); face(k, t, 2); const h = t.hp; k.input.cast = 0; s.tick(DT); k.input.cast = 1; s.tick(DT); ok(k.fuse, 'fundiu'); run(s, 1.8); ok(t.hp === h, 'estrutura intacta'); });
test('Entre o Zero e o Um: absorve tiros reais de frente até o limite; o excedente atravessa', () => {
  const s = arena([{ id: 'kdoze', rank: 1 }, { id: 'rose', x: 14 }]), [k, r] = s.agents; s.tick(DT); face(k, r); face(r, k); k.input.cast = 2; s.tick(DT); ok(k.zero, 'ativou'); near(k.zero.max, ZR.absorb[0], .1, 'capacidade'); r.aimT = 1; r.weapon.spread = r.weapon.aimSpread = 0; const h = k.hp; r.input.fire = true; s.tick(DT); ok(k.hp === h && k.zero && k.zero.n === 1, 'bloqueou o tiro'); k.zero.hp = 30; r.fireCd = 0; r.ammo = 5; r.input.fire = true; s.tick(DT); ok(k.hp < h, 'excedente atravessa'); });
test('Entre o Zero e o Um: não cobre costas, corpo a corpo nem áreas; expira em 1,2 s; pode ser cancelada', () => {
  let s = arena([{ id: 'kdoze', rank: 1 }, { id: 'rose', x: 14 }]), [k, r] = s.agents; s.tick(DT); face(r, k); k.yaw = Math.PI / 2; k.input.cast = 2; s.tick(DT); r.weapon.spread = r.weapon.aimSpread = 0; const h = k.hp; r.input.fire = true; s.tick(DT); ok(k.hp < h, 'costas expostas'); run(s, 1.25); ok(!k.zero && k.abilities[2].cd > k.abilities[2].def.cd[0] - 2, 'terminou e entrou em recarga');
  s = arena([{ id: 'kdoze', rank: 1 }, { id: 'dante', x: 2 }], { off: 0 }); [k, r] = s.agents; s.tick(DT); face(k, r); face(r, k); k.input.cast = 2; s.tick(DT); let h2 = k.hp; r.input.melee = true; run(s, .3); ok(k.hp < h2, 'soco passa'); h2 = k.hp; damage(s, k, 20, { src: r, type: 'ability', ab: 'caustic', dot: true }); ok(k.hp < h2, 'área no chão passa'); k.input.fire = true; const am = k.ammo; s.tick(DT); ok(k.ammo === am, 'não atira'); k.input.cast = 2; s.tick(DT); ok(!k.zero, 'cancelou'); k.input.fire = true; s.tick(DT); ok(k.ammo === am - 1, 'contra-ataca'); });
test('Entre o Zero e o Um intercepta projéteis físicos', () => { const s = arena([{ id: 'kdoze', rank: 1 }, { id: 'vera', x: 12 }]), [k, v] = s.agents; s.tick(DT); face(k, v); face(v, k); v.weapon.spread = 0; v.input.fire = true; s.tick(DT); v.input.fire = false; ok(s.projectiles.length > 0, 'projétil real'); k.input.cast = 2; const h = k.hp; run(s, .5); ok(k.hp >= h && k.zero.n > 0, 'parou no ar'); });
test('Passo Impossível: esquiva grátis, 40% maior, com recarga interna', () => { const dist = w => { const s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 16 }]), [k] = s.agents; s.tick(DT); if (w) k.warp = s.time + 4; const x = k.x, st = k.stam; k.input.mx = 1; k.input.dash = true; s.tick(DT); k.input.mx = 0; run(s, .21); return [k.x - x, st - k.stam, s]; }; const a = dist(0), b = dist(1); near(b[0] / a[0], 1.4, .06, 'distância'); ok(a[1] > .9 && b[1] < .05, 'stamina'); ok(ev(b[2], 'afterimage').length === 1, 'imagem residual'); });
test('Dimensão: 1,2 s interrompível, 5 s, lentidão, velocidade e fim com a morte', () => {
  let s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 5 }], { off: 0 }), [k, u] = s.agents; s.tick(DT); k.input.cast = 3; run(s, 1.0); ok(!k.dimZ, 'ainda preparando'); run(s, .6); ok(k.inDim, 'aberta'); near(u.fx.slow, .25, .001, 'lentidão'); near(k.fx.haste, .2, .001, 'velocidade'); face(k, u); u.x += 1; k.input.fire = true; s.tick(DT); run(s, 4.7); ok(!k.inDim, 'fechou após 5 s');
  s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 5 }], { off: 0 }); [k, u] = s.agents; s.tick(DT); k.input.cast = 3; run(s, .5); addStatus(s, k, 'stun', .3, 1, u); run(s, 1.5); ok(!k.dimZ && !k.inDim, 'interrompida'); ok(k.abilities[3].cd < DM.cd[0] * .45, 'devolve parte da recarga');
  s = arena([{ id: 'kdoze', rank: 1 }, { id: 'silas', x: 5 }], { off: 0 }); [k, u] = s.agents; s.tick(DT); k.input.cast = 3; run(s, 1.4); ok(s.zones.some(z => z.kind === 'dimension'), 'zona'); k.hp = 1; damage(s, k, 500, { src: u, type: 'true' }); run(s, .1); ok(!s.zones.some(z => z.kind === 'dimension'), 'morte encerra'); });
test('Bots da Kdoze: recarga inimiga só por observação', () => { const s = new Sim(world, { seed: 9, headless: true, roster: buildRoster({ seed: 9 }), createBrain, createMind }); run(s, 3); const b = s.agents[0].brain, u = s.agents.find(q => q.team === 1); u.act = { k: 'cast', t: s.time, n: 0, id: 'x' }; ok(b.per.spent(u) === 0, 'não viu, não sabe'); });

// ---------- Economia, loja e habilidades ----------
const troopsOf = s => s.units.filter(u => u.kind === 'troop' && u.alive);
const bots = (seed, o = {}) => new Sim(world, { seed, headless: true, roster: buildRoster({ seed }), createBrain, createMind, ...o });
test('Graus de habilidade exigem níveis 4, 8 e 13', () => { const s = arena([{ id: 'silas' }, { id: 'rose', x: 40 }]), [a] = s.agents; a.points = 9; for (const b of a.abilities) b.rank = 0; for (let r = 0; r < 4; r++) { a.level = RANK_LEVELS[r] - 1; ok(!s.canRank(a, 0), `grau ${r + 1} liberado cedo`); a.level = RANK_LEVELS[r]; ok(s.canRank(a, 0), `grau ${r + 1} travado no nível certo`); ok(s.rankLevel(a, 0) === RANK_LEVELS[r], 'nível informado'); s.rankUp(a, 0); } ok(!s.canRank(a, 0), 'passou do grau 4'); });
test('Loja: venda devolve metade e acúmulo tem teto', () => { ok(ECON.sell === .5, 'venda'); near(softCap(.5, [.55, .6]), .5, 1e-9, 'abaixo do teto'); near(softCap(.75, [.55, .6]), .67, 1e-9, 'acima do teto'); const s = arena([{ id: 'silas' }, { id: 'rose', x: 40 }]), [a] = s.agents; a.items = ITEMS.filter(i => i.stats.cdr).map(i => i.id); s.recalcStats(a); ok(a.stats.cdr <= STACK.cdr + 1e-9, `recarga ${a.stats.cdr}`); a.items = ITEMS.filter(i => i.stats.lifesteal).map(i => i.id); s.recalcStats(a); ok(a.stats.lifesteal <= STACK.lifesteal + 1e-9, `roubo ${a.stats.lifesteal}`); });
test('Abate divide butim com o time e a experiência alcança quem ficou para trás', () => { const s = arena([{ id: 'silas' }, { id: 'rose', team: 1, x: 8 }, { id: 'vera', team: 0, x: 60 }]), [a, u, m] = s.agents; const g = m.gold, h = a.gold; s.killAgent(u, a, {}); ok(m.gold > g && a.gold - h > (m.gold - g) * 4, `butim ${m.gold - g} abate ${a.gold - h}`); s.meanLv = 10; a.level = 4; u.level = 16; a.xp = u.xp = 0; s.gain(a, 0, '', 100); s.gain(u, 0, '', 100); ok(a.xp > 120 && u.xp < 80 && u.xp >= 100 * CATCHUP.min, `xp ${a.xp} × ${u.xp}`); });
test('Dificuldade só mexe em habilidade e cresce degrau a degrau', () => { const D = Object.values(DIFFS), bad = ['hp', 'dmg', 'gold', 'armor', 'speed']; for (const d of D) for (const k of bad) ok(!(k in d), `atributo ${k} na dificuldade`); for (let i = 1; i < D.length; i++) { ok(D[i].react[0] < D[i - 1].react[0] && D[i].trackErr < D[i - 1].trackErr && D[i].head > D[i - 1].head && D[i].tactics > D[i - 1].tactics, D[i].name); } });
test('Emparelhamento: rival acima do seu time, nunca além do Especialista', () => { for (let l = 0; l <= 3; l += .25) ok(rivalLevel(l) >= l && rivalLevel(l) <= 3 && rivalLevel(l) - l <= .8, `nível ${l}: ${rivalLevel(l)}`); });
// ---------- Tropas pequenas, coleta e mata ----------
test('Onda leva miudezas e bombas a todas as rotas, nos dois times', () => { const s = bots(4); run(s, WAVE.first + WAVE.every + 3); for (const l of LANES) for (const t of [0, 1]) { const U = troopsOf(s).filter(u => u.team === t && u.lane === l); ok(U.filter(u => u.type === 'mini').length >= WAVE.minis, `${l}/${t}: ${U.filter(u => u.type === 'mini').length} miúdos`); } ok(LANES.every(l => [0, 1].every(t => troopsOf(s).some(u => u.type === 'bomb' && u.team === t && u.lane === l))), 'faltou bomba na segunda onda'); });
test('Bomba abatida por agente explode no meio da própria tropa', () => { const s = bots(4); run(s, WAVE.first + WAVE.every + 2); const b = troopsOf(s).find(u => u.type === 'bomb'), a = s.agents.find(q => q.team !== b.team), al = troopsOf(s).find(u => u.team === b.team && u !== b && u.type === 'melee'); al.x = b.x + 1; al.z = b.z; al.y = b.y; s.rebuildHash(); const h = al.hp; damage(s, b, 9999, { src: a, type: 'gun' }); run(s, 1.2); ok(!b.alive, 'bomba viva'); ok(al.hp < h, 'aliada ilesa'); });
test('Pontos de coleta espelhados, alcançáveis e fora das paredes', () => { const s = bots(4), N = s.nodes; ok(N.length >= 50, `são ${N.length}`); for (const n of N) { ok(N.some(q => Math.abs(q.x + n.x) < .1 && Math.abs(q.z - n.z) < .1 && q.node === n.node), `${n.node} ${n.x | 0},${n.z | 0} sem par`); const p = world.nav.find(n.x, n.y - n.h / 2 + .5, n.z, 5); ok(p >= 0 && world.nav.polys[p].comp === 0, `${n.node} ${n.x | 0},${n.z | 0} fora do alcance`); } });
test('Quebrar um veio rende Aetherium a quem quebrou e ele volta depois', () => { const s = arena([{ id: 'silas' }, { id: 'rose', x: 40 }]), [a] = s.agents, n = s.nodes.find(q => q.node === 'vein'), g = a.gold; s.damageDest(n, 1e5, null); ok(!n.dead, 'tropa não deveria coletar'); s.damageDest(n, 1e5, a); ok(n.dead && a.gold - g >= NODES.vein.gold && a.rec.nodes === 1, `ouro ${a.gold - g}`); run(s, NODES.vein.respawn + 1.5); ok(!n.dead && n.hp > 0, 'não voltou'); });
test('Jarros, cactos e vagonetes pagam conforme o trabalho, e o cacto também cura', () => { const s = arena([{ id: 'silas' }, { id: 'rose', x: 40 }]), [a] = s.agents, n = k => s.nodes.find(q => q.node === k), pay = k => { const g = a.gold; s.damageDest(n(k), 1e5, a); return a.gold - g; }; const pot = pay('pot'), cart = pay('cart'); a.hp = 100; const cac = pay('cactus'); ok(pot < cac && cac < cart && cart > NODES.vein.gold, `${pot} ${cac} ${cart}`); ok(a.hp > 100, 'cacto não curou'); for (const k in NODES) if (NODES[k].gold) ok(s.nodes.filter(q => q.node === k).length % 2 === 0, `${k} sem par`); });
test('Trilha de lascas: recolhe ao passar, paga bônus completa e volta depois', () => { const s = arena([{ id: 'silas' }, { id: 'rose', x: 40 }]), [a] = s.agents; for (const T of s.trails) { ok(T.pts.length === 5, T.n); ok(s.trails.some(q => q.n === T.n && near2(q.x, -T.x) && near2(q.z, T.z)), `${T.n}: sem par do outro lado`); } const T = s.trails[0], g = a.gold; for (const p of T.pts) { Object.assign(a, { x: p.x, y: p.y, z: p.z, vx: 0, vz: 0 }); run(s, .1); } const v = a.gold - g; ok(v >= SHARD.gold * 5 + SHARD.full, `ouro ${v}`); ok(T.pts.every(p => p.next > s.time), 'não sumiu'); a.x += 30; run(s, SHARD.respawn + 1); ok(T.pts.every(p => p.next <= s.time), 'não voltou'); });
test('Caixa comum paga pouco e só para quem quebrou', () => { const s = arena([{ id: 'silas' }, { id: 'rose', x: 40 }]), [a, b] = s.agents, d = map.destructibles.find(q => !q.node && q.prop.t === 'crate' && Math.abs(q.x) < 240), g = a.gold, h = b.gold; s.damageDest(d, 1e5, a); ok(a.gold - g >= CRATE_GOLD && a.gold - g < CRATE_GOLD * 2 && b.gold - h < 1, `ouro ${a.gold - g}`); });
test('Bots coletam no caminho sem deixar a rota', () => { const s = bots(4); run(s, 150); const n = s.agents.reduce((q, a) => q + (a.rec.nodes || 0), 0); ok(n >= 6, `${n} pontos em 150 s`); for (const T of s.teams) ok(T.mind.mates.length === 6, 'time'); });
// ---------- Trem ----------
test('Trem do Eclipse anda sem trancos nas três rotas, nos dois sentidos', () => { for (const own of [0, 1]) for (const lane of LANES) { const s = arena([{ id: 'silas' }, { id: 'rose', x: 40 }]), t = s.train; for (const q of s.structs) if (q.team !== own && q.lane === lane) q.alive = false; t.arrive(); t.prog = 1e9; t.capTeam = own; t.stationStep(DT); t.choose(lane); let pv = null, n = 0; for (let i = 0; i < 60 * 90 && t.state === 'moving'; i++) { s.time += DT; t.move(DT); if (t.state !== 'moving') break; const c = t.cars.map(q => [q.x, q.y, q.z, q.yaw, q.pitch]); if (pv) c.forEach((q, j) => { const p = pv[j], dy = Math.abs(q[1] - p[1]), dw = Math.abs(Math.atan2(Math.sin(q[3] - p[3]), Math.cos(q[3] - p[3]))), dp = Math.abs(q[4] - p[4]); ok(dy < .05 && dw < .03 && dp < .02 && Math.hypot(q[0] - p[0], q[2] - p[2]) < .2, `${lane} vagão ${j} em ${q[0].toFixed(0)},${q[2].toFixed(0)}: altura ${dy.toFixed(2)}, giro ${dw.toFixed(3)}, inclinação ${dp.toFixed(3)}`); }); pv = c; n++; } ok(n > 1500, `andou só ${n} quadros`); t.remove(); } });
test('Ídolo Solar abençoa quem estava junto na quebra', () => { const s = arena([{ id: 'silas' }, { id: 'rose', x: 40 }, { id: 'vera', team: 0, x: 80 }]), [a, u, m] = s.agents, n = s.nodes.find(q => q.node === 'idol'); Object.assign(a, { x: n.x + 3, z: n.z, y: n.y }); s.damageDest(n, 1e5, a); const h = q => q.statuses.some(x => x.k === 'dmgUp'); ok(h(a) && !h(u) && !h(m), 'bênção só para quem está perto'); });
// ---------- Rotas ----------
test('Bots se dividem em dois por rota e reforçam sem abandonar as outras', () => { const s = bots(11); run(s, 40); for (const T of s.teams) for (const l of LANES) ok(T.mind.pairOf(l).length === 2, `${l}: ${T.mind.pairOf(l).length}`); let two = 0, n = 0, rf = 0; for (let i = 0; i < 40; i++) { run(s, 5); for (const T of s.teams) { rf = Math.max(rf, T.mind.reinf.size); const c = LANES.map(l => T.mind.mates.filter(a => a.alive && T.mind.laneOf(a.x, a.z) === l).length); n++; if (Math.max(...c) <= 3) two++; } } ok(two / n > .7, `amontoados em ${((1 - two / n) * 100) | 0}% do tempo`); });
test('Caçada: três bots fecham em cima do mais procurado', () => { const s = bots(6); run(s, 20); s.time = 700; const M = s.teams[0].mind, f = s.agents.find(a => a.team === 1); s.agents.filter(a => a.team === 0).forEach((a, i) => { a.x = f.x + 20 + i * 4; a.z = f.z; a.y = f.y; }); f.wanted = 4; f.price = 700; M.intel.clear(); M.intel.set(f.id, { u: f, x: f.x, z: f.z, y: f.y, t: s.time }); let k = 0; for (; k < 40 && !(M.plan && M.plan.type === 'hunt'); k++) { M.plan = null; M.huntT = 0; M.considerPlan(); } ok(M.plan && M.plan.type === 'hunt' && M.plan.u === f, 'sem caçada'); ok(M.plan.need === 3, 'mínimo'); });
// ---------- Deslize ----------
test('Deslize sempre termina, mesmo segurando agachar ou encadeando esquivas', () => {
  const go = f => { const s = arena([{ id: 'silas' }, { id: 'rose', x: 150 }]), [a] = s.agents; let r = 0, mx = 0, vm = 0; const yaw = -Math.PI / 2; for (let i = 0; i < 60 * 9; i++) { const t = i * DT; if (a.x > FLAT.x + 14) a.x -= 24; a.yaw = yaw; Object.assign(a.input, { mx: 1, mz: 0, dash: false, crouch: false, jump: false }); f(a, t, i); s.tick(DT); if (a.sliding) { r += DT; mx = Math.max(mx, r); vm = Math.max(vm, Math.hypot(a.vx, a.vz)); } else r = 0; } return [mx, vm]; };
  const [m1] = go((a, t) => { a.input.crouch = t > 1.2; }), [m2] = go((a, t, i) => { if (t > 1.2) { a.input.dash = i % 50 === 0; a.input.crouch = i % 50 > 8; } }), [m3] = go((a, t) => { a.input.crouch = t > 1.2 && t % .25 < .2; }); ok(m1 > .4, `deslizou só ${m1.toFixed(2)} s`); for (const m of [m1, m2, m3]) ok(m < 1.6, `deslize de ${m.toFixed(2)} s`);
});
// ---------- Builds e compra automática ----------
test('Builds prontas: três por agente, todas cabem e mudam o jeito de jogar', () => { for (const a of AGENTS) { const P = presets(a.id); ok(P.length === 3 && new Set(P.map(b => b.id)).size === 3, a.id); for (const b of P) { ok(b.items.every(i => ITEM[i]) && new Set(b.items).size === b.items.length, `${a.id}/${b.id}: itens`); const r = outcome(b.items); ok(!r.out.length, `${b.name}: não cabe ${r.out}`); ok(r.own.length <= SLOTS && r.cost > 18000 && r.cost < 32000, `${b.name}: ${r.own.length} itens, ${r.cost}`); ok(phases(b.items).length === 3, `${b.name}: etapas`); } ok(new Set(P.map(b => b.items.slice(0, 5).join())).size === 3, `${a.id}: começos iguais`); } });
test('Plano de compras diz o que vem agora, o próximo e o que falta', () => { const O = ['polvora', 'ponta', 'placas']; let p = plan(O, [], 0); ok(!p.now.length && p.next.id === 'polvora' && p.next.have < p.next.cost, 'próximo sem ouro'); p = plan(O, [], 5000); ok(p.now[0].id === 'polvora' && p.now.every(q => q.ok), 'o que já dá para comprar'); for (const a of AGENTS) for (const b of presets(a.id)) { const q = plan(b.items, [], 300), n = nextBuy(b.items, [], 300); ok((q.now[0] || q.next).id === n.id, `${b.name}: plano e compra automática discordam`); } });
test('Compra automática segue a ordem, guarda ouro e adianta componentes', () => {
  const O = ['polvora', 'ponta', 'placas']; ok(nextBuy(O, [], 499).ok === false && nextBuy(O, [], 499).id === 'polvora', 'sem ouro, espera'); ok(nextBuy(O, [], 500).id === 'polvora' && nextBuy(O, [], 500).ok, 'primeiro item'); const c = nextBuy(O, ['ponta'], 600); ok(c.ok && c.goal === 'placas' && c.id === ITEM.placas.from, 'componente antes da evolução'); ok(!nextBuy(O, ['ponta', 'colete'], 600).ok, 'guarda para a evolução'); ok(nextBuy(O, ['ponta', 'placas'], 9999) === null, 'build completa'); ok(has('polvora', ['ponta']), 'evolução conta como o componente');
  for (const a of AGENTS) for (const b of presets(a.id)) { let own = [], gold = 600, spent = 0; for (let t = 0; t < 45; t++) { gold += 700; for (let i = 0; i < 4; i++) { const n = nextBuy(b.items, own, gold); if (!n || !n.ok) break; const it = ITEM[n.id]; ok(!canEquip(it, own), `${b.name}: ${n.id}`); const v = itemCost(it, own); ok(v === n.cost && v <= gold, 'custo'); gold -= v; spent += v; own = own.filter(o => o !== it.from); own.push(n.id); } } ok(nextBuy(b.items, own, 1e6) === null, `${b.name}: não terminou`); ok(spent <= outcome(b.items).cost + 500, `${b.name}: gastou ${spent}`); }
});
test('Compra na simulação só na base, no comerciante ou à espera de renascer', () => { const s = arena([{ id: 'silas' }, { id: 'rose', x: 60 }]), [a] = s.agents; a.gold = 5000; ok(s.buy(a, 'polvora'), 'longe da loja'); const m = map.merchants[0]; a.x = m.x + 1; a.z = m.z + 1; a.lastAgentHit = s.time; ok(s.buy(a, 'polvora'), 'em combate'); a.lastAgentHit = -99; ok(!s.buy(a, 'polvora') && a.items.includes('polvora'), 'no comerciante'); const b = map.spawns[a.team]; a.x = b.x; a.z = b.z; ok(!s.buy(a, 'botas'), 'na base'); });
test('Builds próprias: cópia, escolha, código e ordem antiga', () => { const P = { loadout: { silas: ['polvora', 'nada', 'botas'] }, builds: {} }; ok(current(P, 'silas').items.join() === 'polvora,botas', 'ordem antiga aproveitada'); ok(!P.loadout.silas, 'migrada uma vez'); const c = copyBuild(P, 'rose', presets('rose')[1]); ok(current(P, 'rose').id === c.id && !c.preset, 'cópia em uso'); c.name = 'É a melhor. 100% <b>'; const d = decode(encode('rose', c)); ok(d.agent === 'rose' && d.items.join() === c.items.join() && !/[<>]/.test(d.name), 'código'); for (const x of ['', 'SF1.rose.a.zz', 'SF1.ninguem.a.00', 'SF2.rose.a.00', '%%', 'SF1.rose.%.00']) ok(decode(x) === null, `aceitou ${x}`); choose(P, 'rose', 'clinico'); ok(current(P, 'rose').preset, 'volta à pronta'); for (let i = 0; i < 6; i++) copyBuild(P, 'rose', presets('rose')[0]); ok(mine(P, 'rose').own.length === 4, 'limite de quatro'); });
// ---------- Skins ----------
const summerNames = {
  vera: 'Brisa de Cobre', luna: 'Maré Lunar', rose: 'Rosa dos Ventos', nyx: 'Maré Selvagem',
  aurora: 'Sol de Âmbar', iris: 'Cartas ao Mar', kdoze: 'Maré Solar',
};
test('Skins disponíveis por agente, com figurinos de verão para as sete agentes', () => {
  for (const { id } of AGENTS) {
    const skins = skinsFor(id), ids = new Set(skins.map(s => s.id));
    ok(ids.size === skins.length && ids.has('classic') && ids.has('sunset'), id + ': catálogo incompleto ou duplicado');
    ok(skins.find(s => s.id === 'summer')?.name === summerNames[id], id + ': skin de verão');
    for (const s of skins) ok(s.name && s.colors.length && s.colors.every(c => /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)), id + ': prévia de ' + s.id);
  }
});
test('Skins em perfis antigos, escolhas independentes e retorno ao visual clássico', () => {
  const p = {};
  ok(equippedSkin(p, 'kdoze').id === 'classic', 'perfil sem skins');
  equipSkin(p, 'kdoze', 'summer');
  ok(equippedSkin(p, 'luna').id === 'classic', 'a escolha de Kdoze afetou Luna');
  for (const id of Object.keys(summerNames)) equipSkin(p, id, 'summer');
  equipSkin(p, 'silas', 'sunset');
  const salvo = JSON.parse(JSON.stringify(p));
  for (const [id, name] of Object.entries(summerNames)) ok(equippedSkin(salvo, id).name === name, id + ': verão após recarregar');
  equipSkin(salvo, 'silas', 'summer');
  equipSkin(salvo, 'kdoze', 'inexistente');
  ok(equippedSkin(salvo, 'silas').id === 'sunset' && equippedSkin(salvo, 'kdoze').id === 'summer', 'troca inválida apagou uma escolha');
  salvo.skins.silas = 'inexistente';
  ok(equippedSkin(salvo, 'silas').id === 'classic', 'skin salva desconhecida');
  equipSkin(salvo, 'kdoze', 'classic');
  ok(equippedSkin(salvo, 'kdoze').id === 'classic', 'voltar ao clássico');
  ok(equippedSkin(salvo, 'luna').id === 'summer', 'a troca de Kdoze apagou a escolha de Luna');
});
test('Skins preservam o modelo clássico, os pesos dos ossos e o cache por nível de detalhe', () => {
  for (const id of [...Object.keys(summerNames), 'silas']) for (const key of [id, id + '~']) {
    const look = AGENT[id].look, base = charGeo(key, look), colors = base.attributes.color.array.slice(), seen = new Set();
    for (const { id: skin } of skinsFor(id)) {
      const tag = key + '/' + skin, g = charGeo(key, look, undefined, skin);
      const { position, color, skinIndex, skinWeight } = g.attributes;
      ok(g.userData.skinId === skin, tag + ': skin incorreta');
      deepStrictEqual(g.userData.D, base.userData.D, tag + ': proporções alteradas');
      if (id === 'luna' && skin === 'summer') {
        for (const bone of [B.wpR, B.wpL]) {
          ok(skinIndex.array.some((b, i) => b === bone && skinWeight.array[i] > 0), tag + ': falta arma no osso ' + bone);
        }
      }
      ok(!seen.has(g) && g === charGeo(key, look, undefined, skin), tag + ': cache');
      seen.add(g);
      if (key !== id) ok(position.count < charGeo(id, look, undefined, skin).attributes.position.count, tag + ': versão leve');
      if (skin === 'classic') ok(g === base, tag + ': padrão');
      else ok(g !== base && color.array.some((v, i) => v !== colors[i]), tag + ': cores alternativas');
      ok(Object.values(g.attributes).every(a => a.count === position.count && a.array.every(Number.isFinite)), tag + ': atributos');
      ok(skinIndex.array.every(b => b >= 0 && b < PARENT.length), tag + ': osso inexistente');
      const w = skinWeight.array;
      ok(w.every(v => v >= 0 && v <= 1), tag + ': peso fora do intervalo');
      for (let i = 0; i < w.length; i += 4) {
        if (Math.abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 1) > 1e-5) throw new Error(tag + ': pesos inválidos no vértice ' + i / 4);
      }
    }
    ok(charGeo(key, look) === base && base.attributes.color.array.every((v, i) => v === colors[i]), key + ': clássico alterado');
  }
});
test('Skins: pés descalços mantêm o apoio e a articulação de perto e de longe', () => {
  for (const id of Object.keys(summerNames)) for (const foot of [B.ftR, B.ftL]) {
    const tips = [id, id + '~'].map(key => {
      const { position, aux, skinIndex, skinWeight } = charGeo(key, AGENT[id].look, undefined, 'summer').attributes;
      const tag = key + (foot === B.ftR ? ' pé direito' : ' pé esquerdo');
      let heel = Infinity, forefoot = Infinity, tip = Infinity, joint = false;
      for (let j = 0; j < skinIndex.array.length; j++) {
        if (skinIndex.array[j] !== foot || !skinWeight.array[j]) continue;
        const i = Math.floor(j / 4), y = position.getY(i), z = position.getZ(i);
        ok(position.getX(i) * REST[foot][0] > 0, tag + ': ligado ao lado errado');
        if (y < REST[foot][1]) ok(aux.getX(i) === L.skin, tag + ': calçado abaixo do tornozelo');
        if (!joint && skinWeight.array[j] < 1) {
          for (let k = i * 4; k < i * 4 + 4; k++) {
            if (skinIndex.array[k] === PARENT[foot] && skinWeight.array[k] > 0) joint = true;
          }
        }
        // Em repouso, o calcanhar e a frente da planta devem tocar o chão.
        if (z > .015) heel = Math.min(heel, y);
        if (z < -.09) forefoot = Math.min(forefoot, y);
        tip = Math.min(tip, z);
      }
      ok(joint, tag + ': falta transição entre o pé e a canela');
      near(heel, 0, .01, tag + ': apoio do calcanhar');
      near(forefoot, 0, .01, tag + ': apoio da frente da planta');
      return tip;
    });
    near(tips[1], tips[0], .01, id + ': ponta dos dedos mudou ao trocar o nível de detalhe');
  }
});
test('Skins: Reflexo da Luna usa a skin equipada na partida', () => {
  const sim = arena([{ id: 'luna', rank: 1 }]), [luna] = sim.agents;
  const view = new View(new Three.Scene(), map, {}, { burst() {}, clear() {} });
  view.attach(sim, luna, luna.team, { skins: { luna: 'summer' } });
  ok(sim.cast(luna, 2), 'não lançou Reflexo');
  const copy = sim.units.find(u => u.sub === 'decoy' && u.owner === luna);
  ok(copy, 'não criou cópia');
  view.summon(copy, DT, 1);
  const { ch, rig } = view.sm.get(copy);
  ok(ch.geometry.userData.skinId === 'summer' && rig.id === 'luna', 'visual ou animação incorretos na cópia');
  view.clear();
});
test('Skins dos bots variam por partida sem alterar o perfil, a simulação ou o Reflexo', () => {
  const view = new View(new Three.Scene(), map, {}, { burst() {}, clear() {} });
  const profile = Object.freeze({ skins: Object.freeze({ silas: 'sunset', luna: 'classic' }) });
  const seen = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const sim = arena([{ id: 'silas' }, { id: 'luna', rank: 1 }], { seed });
    const [me, bot] = sim.agents, before = sim.rng.s;
    bot.human = false;
    view.attach(sim, me, me.team, profile);
    const skin = view.byId.get(bot).mesh.geometry.userData.skinId;
    seen.add(skin);
    ok(view.byId.get(me).skinId === 'sunset', 'mudou a escolha do jogador');
    view.attach(sim, me, me.team, { skins: { luna: 'summer' } });
    ok(sim.rng.s === before, 'sorteio consumiu a sequência da simulação');
    ok(view.byId.get(bot).skinId === skin, 'preferência do jogador alterou o bot');
    ok(sim.cast(bot, 2), 'bot não lançou Reflexo');
    const copy = sim.units.find(u => u.sub === 'decoy' && u.owner === bot);
    view.summon(copy, DT, 1);
    ok(view.sm.get(copy).ch.geometry.userData.skinId === skin, 'cópia perdeu a skin do bot');
  }
  deepStrictEqual(seen, new Set(skinsFor('luna').map(s => s.id)));
  view.clear();
});
// ---------- Trilha ----------
const fakeAudio = () => { const log = [], par = v => ({ value: v, setValueAtTime() {}, setTargetAtTime() {} }), node = x => ({ connect() {}, disconnect() {}, ...x }); const c = { currentTime: 0, state: 'running', startRendering: true, createGain: () => node({ gain: par(1) }), createBiquadFilter: () => node({ frequency: par(1), Q: par(1) }), createDelay: () => node({ delayTime: par(0) }), createStereoPanner: () => node({ pan: par(0) }), createBufferSource: () => { const s = node({ playbackRate: par(1), start(t) { ok(!s.on && Number.isFinite(t), 'início'); s.on = 1; log.push([t, s.buffer.k, s.playbackRate.value]); }, stop(t) { ok(s.on && Number.isFinite(t), 'fim'); } }); return s; } }; const buf = new Map(); for (const k in INS) INS[k].forEach((z, i) => buf.set('#' + k + i, { duration: 1, k })); for (const k in DRUM) buf.set('#d' + k, { duration: 1, k: 'd' + k }); return { c, log, M: new Music(c, node({}), { buf, rev: node({}) }) }; };
test('Trilha: compassos completos e lobby sem nada em comum com a partida', () => { for (const k in THEMES) { const t = THEMES[k]; for (const q in t.S) { const S = t.S[q]; if (S.mel.length) ok(S.len === S.ch.length * t.bar, `${k}/${q}: ${S.len} passos`); for (const [, m] of S.mel) ok(m >= 45 && m <= 88, `${k}/${q}: nota ${m}`); } for (const [q] of t.form) ok(t.S[q], `${k}: seção ${q}`); } const L = THEMES.lobby; for (const k of ['dawn', 'noon', 'sunset', 'night', 'eclipse']) { const t = THEMES[k]; ok(t.style !== L.style && t.bar !== L.bar && t.name !== L.name, k); ok(!Object.values(t.S).some(S => S.mel.slice(0, 8).map(n => n[1]).join() === L.S.A.mel.slice(0, 8).map(n => n[1]).join()), `${k}: melodia igual`); } ok(new Set(Object.values(THEMES).map(t => t.style)).size === 7, 'arranjos próprios'); });
test('Trilha: lobby, tensão, abertura e cinco fases tocam e trocam na hora certa', () => {
  const { c, log, M } = fakeAudio(), go = s => { const e = c.currentTime + s; while (c.currentTime < e) { M.sched(c.currentTime, .24); c.currentTime += .05; } }; const old = globalThis.setTimeout; globalThis.setTimeout = f => { f(); return 0; };
  try { M.menu(true); go(160); ok(M.tr.id === 'lobby', 'lobby'); ok(!log.some(q => ['dtaiko', 'dsnare', 'dkick', 'chug', 'ebass'].includes(q[1])), 'bateria de guerra no lobby'); log.length = 0; M.draft(); go(6); ok(M.tr.id === 'draft' && log.some(q => q[1] === 'dtick'), 'contagem'); log.length = 0; const sim = { time: 0, over: false, teams: [{ core: { hp: 1, maxHp: 1 } }] }; const play = (mn, I, s) => { for (let i = 0; i < s; i++) { sim.time = mn * 60; M.state(mn, I, sim, 0, 0); go(1); } }; play(0, 0, 12); ok(M.tr.id === 'dawn' && log.some(q => q[1] === 'dcrash') && log.filter(q => q[1] === 'dtaiko').length > 9, 'abertura'); for (const [mn, id] of [[12, 'noon'], [22, 'sunset'], [32, 'night'], [45, 'eclipse']]) { play(mn, .2, 14); ok(M.tr.id === id, `${id}: tocando ${M.tr.id}`); log.length = 0; play(mn, 0, 12); const a = log.length; M.I = 1; log.length = 0; play(mn, 1, 12); ok(log.length > a * 1.1, `${id}: combate não muda nada (${a} → ${log.length})`); M.I = 0; play(mn, 0, 90); } M.sting(true); go(2); ok(!M.tr, 'fanfarra encerra o tema'); M.menu(true); go(3); ok(M.tr.id === 'lobby', 'volta ao lobby'); } finally { globalThis.setTimeout = old; }
});

const f = process.argv[2]; let bad = 0; for (const [n, fn] of T) { if (f && !n.toLowerCase().includes(f.toLowerCase())) continue; try { fn(); console.log('✓', n); } catch (e) { bad++; console.log('✗', n, '\n   ', e.message); if (process.env.V) console.log(e.stack); } map.col.dyn.length = 0; } console.log(bad ? `\n${bad} falha(s)` : '\nTudo certo'); process.exit(bad ? 1 : 0);
