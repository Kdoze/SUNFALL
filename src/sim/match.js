// Núcleo da partida: relógio, entidades, economia, progressão, visão coletiva e condição de vitória.
// Não depende de renderização; roda igual no navegador e em Node (testes automatizados).
import { RNG, clamp, dist2, Path } from '../core/math.js';
import { ECON, CATCHUP, XP, SKILL_LEVELS, ULT_LEVELS, RANK_LEVELS, STACK, softCap, LEVEL_GROWTH, RESPAWN, WANTED, WAVE, WEAR, STRUCTS, MOVE, TEAMS, NODES, NODE_GROWTH, CRATE_GOLD } from '../data/config.js';
import { AGENT, abVal } from '../data/agents.js';
import { ITEM, itemCost, canEquip } from '../data/items.js';
import { Unit, BASE_FX, tickStatus, addStatus, addShield, damage, heal, splash, knock, updateWeapon, tickSwing, stepProjectiles, stepPush, weaponStats, recalcFx } from './combat.js';
import { stepMovement, startRide } from './movement.js';
import { CAST, ACTIVE, makeAim, stepFuse, endZero } from './abilities.js';
import { spawnWave, stepTroop, stepStructure, stepCamps, stepMob } from './troops.js';
import { EclipseTrain, stepBosses, MapEvents, stepPickups } from './objectives.js';

const HC = 12, HW = 68;
const newInput = () => ({ mx: 0, mz: 0, fire: false, aim: false, jump: false, jumpHold: false, dash: false, crouch: false, reload: false, melee: false, interact: false, mantle: false, cast: -1, item: -1, recall: false });
// Habilidades que dependem de mira: só elas entram na taxa de acerto da análise
export const AIMED = new Set('ricochet bounty charge shock piercer barrel ram caustic tar volatile chain whirl pointblank lance flock upslash boomerang windstep quake hangman chariot stunnade slowfield singularity rupture'.split(' '));
const newRec = () => ({ kills: 0, deaths: 0, assists: 0, dmg: 0, taken: 0, heal: 0, selfHeal: 0, shield: 0, structDmg: 0, objectives: 0, shots: 0, hits: 0, agentHits: 0, heads: 0, gold: 0, troops: 0, camps: 0, chests: 0, cc: 0, revives: 0, interrupts: 0, casts: 0, castHits: 0, bestStreak: 0, wanted: 0, deathLog: [], killLog: [], goldLog: [], fights: 0, soloDeaths: 0, structKills: 0, dist: 0 });

// Coletas pequenas: também aparecem na tela, mesmo abaixo do mínimo dos outros ganhos
const FORAGE = new Set(['coleta', 'lascas', 'caixa']);
export class Sim {
  // roster: [{team, agent, name, human}] — 12 entradas. ai: função opcional que cria o cérebro de cada bot.
  constructor(world, { seed = 1, roster, headless = false, createBrain = null, createMind = null, difficulty = null }) {
    this.map = world.map; this.nav = world.nav; this.headless = headless; this.rng = new RNG(seed); this.seed = seed; this.difficulty = difficulty; this.time = 0; this.tickN = 0;
    this.units = []; this.agents = []; this.structs = []; this.projectiles = []; this.zones = []; this.hazards = []; this.sticky = []; this.timers = []; this.events = []; this.sounds = []; this.sseq = 0; this.log = []; this.listeners = [];
    this.nuggets = []; this.nid = 1; this.waveN = 0; this.nextWave = WAVE.first; this.over = false; this.winner = -1; this.transportOff = false; this.firstBlood = false; this.collapsed = false; this.hash = Array.from({ length: HW * HW }, () => []);
    this.map.col.dyn.length = 0; for (const d of this.map.destructibles) { d.dead = false; d.hp = d.maxHp; d.col.off = false; if (d.node) this.setupNode(d); } this.nodes = this.map.destructibles.filter(d => d.node && NODES[d.node].gold); this.nav.blocked2 = null;
    this.teams = [0, 1].map(i => ({ id: i, kills: 0, gold: 0, buffs: { colosso: 0, serpente: 0 }, revive: false, structsLost: 0, mind: null }));
    this.camps = this.map.camps.map(c => ({ ...c, alive: [], next: { swarm: 45, small: 60, medium: 75, large: 105 }[c.tier], cleared: -1 }));
    this.chests = this.map.chests.map((c, i) => ({ ...c, id: i, y: c.y ?? this.map.terrain.height(c.x, c.z), next: 60 }));
    this.pickups = this.map.pickups.map((c, i) => ({ ...c, id: i, y: c.y ?? this.map.terrain.height(c.x, c.z), next: 0 }));
    this.trails = this.map.trails.map(T => { const x = T.pts.reduce((q, p) => q + p.x, 0) / T.pts.length, z = T.pts.reduce((q, p) => q + p.z, 0) / T.pts.length; return { ...T, x, z, r: Math.max(...T.pts.map(p => dist2(p.x, p.z, x, z))) + 3, by: null, n0: 0, at: -99, pts: T.pts.map(p => ({ ...p, next: 0 })) }; });
    this.beacons = this.map.beacons.map(b => ({ ...b, y: b.y ?? this.map.terrain.height(b.x, b.z), team: -1, until: 0, prog: 0, cap: -1 }));
    this.bosses = { colosso: { next: 420, unit: null }, serpente: { next: 600, unit: null } }; this.train = new EclipseTrain(this); this.mapEvents = new MapEvents(this);
    this.setupStructs(); this.setupLifts();
    roster.forEach((r, i) => this.addAgent(r, i)); this.byId = null;
    if (createMind) for (const t of this.teams) t.mind = createMind(this, t.id);
    if (createBrain) for (const a of this.agents) if (!a.human || a.autopilot) a.brain = createBrain(this, a);
    this.rebuildHash();
  }
  // ---------- infraestrutura ----------
  addUnit(u) { u.sim = this; this.units.push(u); return u; }
  hi(v) { return clamp(Math.floor((v + 408) / HC), 0, HW - 1); }
  rebuildHash() { for (const c of this.hash) if (c.length) c.length = 0; for (const u of this.units) if (u.alive) this.hash[this.hi(u.z) * HW + this.hi(u.x)].push(u); }
  near(x, z, r, fn) { const i0 = this.hi(x - r - 2), i1 = this.hi(x + r + 2), j0 = this.hi(z - r - 2), j1 = this.hi(z + r + 2), R = (r + 3) * (r + 3); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = this.hash[j * HW + i]; for (let k = 0; k < c.length; k++) { const u = c[k], dx = u.x - x, dz = u.z - z; if (dx * dx + dz * dz <= R) fn(u); } } }
  after(t, fn) { this.timers.push({ at: this.time + t, fn }); }
  ev(t, u, d) { if (!this.headless) this.events.push({ t, u, d: d || {} }); }
  emit(type, data = {}) { data.time = this.time; this.log.push(type === 'wave' ? { type, time: this.time } : { ...data, how: data.type, type }); if (this.log.length > 4000) this.log.shift(); for (const l of this.listeners) l(type, data); for (const t of this.teams) if (t.mind) t.mind.onEvent(type, data); this.ev('emit', null, { type, data }); }
  // Sons: única fonte de informação auditiva dos bots.
  noise(u, r, kind) { this.noiseAt(u.x, u.y, u.z, r, u, kind); }
  noiseAt(x, y, z, r, u, kind) { this.sounds.push({ s: ++this.sseq, x, y, z, r, team: u ? u.team : -1, src: u, kind, t: this.time }); if (this.sounds.length > 400) this.sounds.splice(0, 200); }
  hearAll(kind) { this.ev('global', null, { kind }); }
  zone(o) { const z = { t0: this.time, until: this.time + o.dur, acc: 0, id: ++this.nid, ...o }; this.zones.push(z); this.ev('zone', null, { z }); return z; }
  hazard(x, y, z, r, team, dur, kind, follow) { const h = { x, y, z, r, team, t0: this.time, until: this.time + dur, kind, follow, id: ++this.nid }; this.hazards.push(h); return h; }
  // Aviso em linha (trajetória reta visível antes do disparo)
  lane(x, y, z, dx, dz, len, w, team, dur, kind) { const h = { shape: 'lane', x, y, z, dx, dz, len, w, r: w / 2, team, t0: this.time, until: this.time + dur, kind, id: ++this.nid }; this.hazards.push(h); return h; }
  projectile(p) { p.id = ++this.nid; p.born = this.time; this.projectiles.push(p); return p; }
  summon(o) { const u = this.addUnit(new Unit({ kind: 'summon', maxHp: o.hp, armor: 0, thinkT: 0, every: 0, ...o })); u.born = this.time; return u; }
  expire(u) { if (!u.alive) return; u.alive = false; u.removed = true; this.ev('expire', u); }
  aimVel(x, y, z, tx, ty, tz, s) { const dx = tx - x, dy = ty - y, dz = tz - z, d = Math.hypot(dx, dy, dz) || 1; return { vx: dx / d * s, vy: dy / d * s, vz: dz / d * s }; }
  lobVel(x, y, z, tx, ty, tz, T) { return { vx: (tx - x) / T, vy: (ty - y) / T + 9 * T, vz: (tz - z) / T }; }
  damageDest(d, v, src) {
    if (d.dead) return; const ag = src && (src.kind === 'agent' ? src : src.owner && src.owner.kind === 'agent' ? src.owner : null); if (d.node && !ag) return; // só agentes coletam
    d.hp -= v; if (d.hp <= 0) { d.dead = true; d.col.off = true; d.t = this.time + (d.node ? NODES[d.node].respawn : 100); this.ev('destroyed', null, { d, by: ag }); if (d.node) this.breakNode(d, ag); else if (ag && d.prop.t === 'crate' && Math.abs(d.x) < 240) { this.gain(ag, CRATE_GOLD * (1 + this.time / 60 * NODE_GROWTH.gold), 'caixa'); this.ev('crate', ag, { d }); } } else this.ev('desthit', null, { d, by: ag, v });
  }
  // Pontos de coleta: alvo simples para a mira dos bots, prêmio dividido com quem está junto.
  setupNode(d) { const N = NODES[d.node], k = 1 + this.time / 60 * NODE_GROWTH.hp; d.maxHp = d.hp = N.hp * (N.gold ? k : 1); d.u ||= { kind: 'node', d, x: d.x, y: d.y - d.h / 2, z: d.z, radius: N.radius, height: N.height, vx: 0, vz: 0, team: 2, fx: BASE_FX, targetable: true, get alive() { return !d.dead; }, get hp() { return d.hp; }, get maxHp() { return d.maxHp; } }; }
  breakNode(d, ag) {
    const N = NODES[d.node]; if (N.boom) { splash(this, d.x, d.y, d.z, N.boom, N.dmg * (1 + this.time / 60 * .03), { src: ag, type: 'barrel' }, .5); this.ev('explosion', null, { x: d.x, y: d.y, z: d.z, r: N.boom, kind: 'barrel' }); this.noise(ag, 45, 'explosão'); return; }
    const g = N.gold * (1 + this.time / 60 * NODE_GROWTH.gold); this.gain(ag, g, 'coleta'); ag.rec.nodes = (ag.rec.nodes || 0) + 1; for (const a of this.agents) if (a !== ag && a.alive && a.team === ag.team && dist2(a.x, a.z, d.x, d.z) < 22) this.gain(a, g * N.share, 'coleta');
    if (N.heal) heal(this, ag, ag.maxHp * N.heal, null); if (N.stam) ag.stam = Math.min(ag.stats.stamina, ag.stam + N.stam); if (N.ammo) ag.ammo = Math.max(ag.ammo, this.magOf(ag)); if (N.buff) { for (const a of this.agents) if (a.alive && a.team === ag.team && dist2(a.x, a.z, d.x, d.z) < 22) { addStatus(this, a, 'dmgUp', N.buff, .08, ag, { id: 'idol' }); addStatus(this, a, 'haste', N.buff, .06, ag, { id: 'idol' }); } this.emit('idol', { a: ag, g, d }); }
    this.ev('node', ag, { d, g });
  }
  hitDest(x, y, z, r, v, src) { for (const d of this.map.destructibles) if (!d.dead && Math.abs(d.x - x) < r + .6 && Math.abs(d.z - z) < r + .6 && Math.abs(d.y - y) < r + 1) this.damageDest(d, v, src); }

  // ---------- estruturas ----------
  setupStructs() {
    for (const s of this.map.structures) {
      const S = STRUCTS[s.kind]; s.col.off = false;
      this.structs.push(this.addUnit(new Unit({ kind: 'structure', kind2: s.kind, S, team: s.team, lane: s.lane, tier: s.tier, gen: s.gen, x: s.x, y: s.y, z: s.z, radius: S.radius + .15, height: S.height, hp: S.hp, maxHp: S.hp, armor: 20, spirit: 20, cd: 1, scan: this.rng.next() * .2, tgt: null, heat: 0, col: s.col, yaw: s.team ? Math.PI / 2 : -Math.PI / 2 })));
    }
    this.railD = {}; for (const l of ['top', 'mid', 'bot']) this.railD[l] = this.structs.filter(s => s.lane === l).map(s => ({ s, d: this.map.skyrails[l].project(s.x, s.z, {}).d }));
  }
  laneOpen(team, lane) { return !this.structs.some(s => s.team === team && s.lane === lane && s.alive); }
  baseOpen(team) { return ['top', 'mid', 'bot'].some(l => this.laneOpen(team, l)); }
  vulnerable(s) {
    if (!s.alive) return false; if (s.kind2 === 'core') return !this.structs.some(q => q.team === s.team && q.kind2 === 'generator' && q.alive);
    if (s.kind2 === 'generator') return this.baseOpen(s.team); for (const q of this.structs) if (q.team === s.team && q.lane === s.lane && q.tier < s.tier && q.alive) return false; return true;
  }
  frontStruct(team, lane) { let b = null; for (const q of this.structs) if (q.team === team && q.lane === lane && q.alive && (!b || q.tier < b.tier)) b = q; return b; }
  railRange(lane, team) {
    const L = this.railD[lane], len = this.map.skyrails[lane].length; const own = L.filter(q => q.s.team === team && q.s.alive).map(q => q.d), foe = L.filter(q => q.s.team !== team && q.s.alive).map(q => q.d);
    if (team === 0) { const front = foe.length ? Math.min(...foe) - 34 : len - 20, o = own.length ? Math.max(...own) : 60, foeLost = foe.length < 3; return [0, Math.min(front, foeLost && own.length ? front : o + 26)]; }
    const front = foe.length ? Math.max(...foe) + 34 : 20, o = own.length ? Math.min(...own) : len - 60, foeLost = foe.length < 3; return [Math.max(front, foeLost && own.length ? front : o - 26), len];
  }
  setupLifts() { this.lifts = this.map.lifts.map(l => { const c = { type: 0, x: l.x, z: l.z, hx: l.hx, hz: l.hz, y0: l.y0 - .3, y1: l.y0, c: 1, s: 0, yaw: 0, r: 2.3, dyn: true, mat: 'metal', vy: 0 }; this.map.col.dyn.push(c); return { ...l, col: c }; }); }
  stepLifts(dt) { for (const l of this.lifts) { const y = l.col.y1; let ty = y; if (!this.transportOff) { const p = (this.time % l.period) / l.period, k = p < .25 ? 0 : p < .5 ? (p - .25) * 4 : p < .75 ? 1 : 1 - (p - .75) * 4; ty = l.y0 + (l.y1 - l.y0) * k; } l.col.vy = (ty - y) / dt; l.col.y1 = ty; l.col.y0 = ty - .3; } }
  setCollapse(on) {
    if (on === this.collapsed) return; this.collapsed = on; const D = this.map.col.dyn;
    if (on) { this.rubble = this.map.collapses.map(c => { const h = this.map.terrain.height(c.x, c.z), q = { type: 0, x: c.x, z: c.z, hx: 10, hz: 2.4, y0: h - 3, y1: h + 11, c: 1, s: 0, yaw: 0, r: 10.3, dyn: true, noStand: true, mat: 'rock', rubble: true }; D.push(q); return q; }); this.nav.blocked2 = this.map.collapses.map(c => ({ x: c.x, z: c.z, r: 8 })); for (const a of this.agents) for (const q of this.rubble) if (Math.abs(a.x - q.x) < 11 && Math.abs(a.z - q.z) < 3.4 && a.y < q.y1) { a.z = q.z + (a.z > q.z ? 3.6 : -3.6); } }
    else { for (const q of this.rubble) { const i = D.indexOf(q); if (i >= 0) D.splice(i, 1); } this.nav.blocked2 = null; }
  }

  // ---------- agentes ----------
  addAgent(r, i) {
    const def = AGENT[r.agent], s = this.map.spawns[r.team], k = this.agents.filter(a => a.team === r.team).length;
    const a = this.addUnit(new Unit({ kind: 'agent', team: r.team, def, name: r.name, human: !!r.human, autopilot: r.autopilot, skill: r.skill, persona: r.persona, slot: i, idx: k, radius: MOVE.radius, height: MOVE.height, x: s.x, y: s.y, z: s.z + (k - 2.5) * 2.4, yaw: r.team ? Math.PI / 2 : -Math.PI / 2 }));
    Object.assign(a, { weapon: { ...def.weapon }, input: newInput(), rec: newRec(), level: 1, xp: 0, gold: ECON.start, totalGold: ECON.start, items: [], itemCd: {}, points: 1, attr: 0, pas: {}, hist: [], histT: 0, dmgProfile: [], stam: 3, stamT: 0, grounded: true, dashT: 0, sprintT: 0, sprint: 0, landT: 0, wallT: 0, slideCd: 0, slideT: 0, knockT: 0, lockT: 0, coyote: 0, jumpBuf: 0, aimT: 0, bloom: 0, fireCd: 0, meleeCd: 0, altCd: 0, reloadT: 0, burstLeft: 0, kickP: 0, kickY: 0, lastShot: -99, lastAgentHit: -99, lastDash: -99, specialAir: -99, techCount: 0, shoulder: 1, streak: 0, dstreak: 0, wanted: 0, price: 0, respawnT: 0, act: null, stepT: 0, channel: null, dbl: true });
    a.abilities = def.abilities.map((d, j) => ({ def: d, rank: 0, cd: 0, idx: j })); this.recalcStats(a); a.hp = a.maxHp; a.ammo = this.magOf(a); a.stam = a.stats.stamina; this.agents.push(a); return a;
  }
  magOf(a) { return a.weapon.mag ? Math.round(a.weapon.mag * (1 + a.stats.ammo)) : 0; }
  recalcStats(a) {
    const s = { dmg: 0, rate: 0, ammo: 0, reload: 0, pen: 0, head: 0, crit: 0, hp: 0, armor: 0, spirit: 0, regen: 0, lifesteal: 0, spellsteal: 0, ap: 0, cdr: 0, range: 0, dur: 0, heal: 0, speed: 0, stamina: 0, stamRegen: 0, jump: 0, slowRes: 0 }, G = LEVEL_GROWTH, d = a.def, l = a.level - 1;
    a.pas = {}; for (const id of a.items) { const it = ITEM[id]; for (const k in it.stats) s[k] += it.stats[k]; if (it.pas) a.pas[it.pas] = true; }
    if (d.id === 'atlas') a.pas.casco = true; if (d.id === 'aurora') a.pas.luz = true; if (d.id === 'kai') s.stamRegen += .25;
    s.ap = (s.ap + l * G.ap) * (a.pas.apmult ? 1.18 : 1); s.cdr = Math.min(STACK.cdr, s.cdr); s.slowRes = Math.min(STACK.slowRes, s.slowRes); s.lifesteal = Math.min(STACK.lifesteal, s.lifesteal); s.speed = softCap(s.speed, STACK.speed); s.dmg = softCap(s.dmg, STACK.dmg); s.dmgMul = 1 + s.dmg + l * G.dmg + a.attr * G.bonusDmg; s.stamina += d.stamina; s.speed += d.speed; s.regen += d.regen * (1 + l * G.regen);
    const mh = d.hp * (1 + l * G.hp + a.attr * G.bonusHp) + s.hp, f = a.maxHp ? a.hp / a.maxHp : 1; if (a.stats) a.hp = a.alive ? Math.max(1, a.hp + Math.max(0, mh - a.maxHp)) : a.hp; a.maxHp = mh; a.hp = Math.min(a.hp, mh); if (!Number.isFinite(f)) a.hp = mh; a.armor = d.armor + s.armor + l * .8; a.spirit = d.spirit + s.spirit + l * .65; a.stats = s;
  }
  gain(a, g, why, xp = g) {
    a.gold += g; a.totalGold += g; a.rec.gold += g; this.teams[a.team].gold += g; if (g >= 15 || FORAGE.has(why)) this.ev('gold', a, { g, why });
    if (a.level < 30 && xp) { a.xp += xp * clamp(1 + ((this.meanLv || a.level) - a.level) * CATCHUP.k, CATCHUP.min, CATCHUP.max); while (a.level < 30 && a.xp >= XP[a.level + 1]) { a.level++; if (SKILL_LEVELS.includes(a.level)) a.points++; else a.attr++; this.recalcStats(a); this.ev('levelup', a, { l: a.level }); } }
  }
  canRank(a, i) { const b = a.abilities[i]; if (a.points <= 0) return false; if (i === 3) return b.rank < 3 && a.level >= ULT_LEVELS[b.rank]; return b.rank < 4 && a.level >= RANK_LEVELS[b.rank]; }
  // Nível exigido pelo próximo grau (0 se já está no máximo).
  rankLevel(a, i) { const b = a.abilities[i], L = i === 3 ? ULT_LEVELS : RANK_LEVELS; return L[b.rank] || 0; }
  rankUp(a, i) { if (!this.canRank(a, i)) return false; a.points--; a.abilities[i].rank++; this.ev('rankup', a, { i }); return true; }
  canShop(a) { if (!a.alive) return true; const s = this.map.spawns[a.team]; if (dist2(a.x, a.z, s.x, s.z) < 22) return true; for (const m of this.map.merchants) if (dist2(a.x, a.z, m.x, m.z) < 7 && this.time - a.lastAgentHit > 4) return true; return false; }
  buy(a, id) { const it = ITEM[id]; if (!it || !this.canShop(a)) return 'Vá até a loja da base ou a um comerciante'; const c = itemCost(it, a.items), e = canEquip(it, a.items); if (e) return e; if (a.gold < c) return 'Aetherium insuficiente'; a.gold -= c; if (it.from && a.items.includes(it.from)) a.items.splice(a.items.indexOf(it.from), 1); a.items.push(id); this.recalcStats(a); this.ev('buy', a, { id }); a.rec.lastBuy = id; (a.rec.buys ||= []).push({ t: this.time, id }); return null; }
  sell(a, id) { const i = a.items.indexOf(id); if (i < 0 || !this.canShop(a)) return 'Indisponível aqui'; a.items.splice(i, 1); const v = ITEM[id].cost * ECON.sell; a.gold += v; this.recalcStats(a); this.ev('sell', a, { id }); return null; }

  quiet(a) { a.quietT = this.time + 6; }
  breakStealth(a) { if (a.fx.stealth) { a.statuses = a.statuses.filter(s => s.k !== 'stealth' && s.id !== 'cloak'); recalcFx(this, a); a.quietT = 0; } }
  consumeStealthBonus(a) { if (a.stealthBonus && this.time < a.stealthUntil) { const v = a.stealthBonus; a.stealthBonus = 0; return v; } return 0; }
  onDash(a) { if (a.pas.cape) { a.capeT = this.time + 1.5; addStatus(this, a, 'haste', 1.5, .2, a, { id: 'cape' }); } if (a.pas.dashshield && this.time > (a.dsCd || 0)) { a.dsCd = this.time + 6; addShield(this, a, 120, 3, null, 'dash'); } }
  abilityHit(a, ab, u) { if (ab.hitN !== ab.castN) { ab.hitN = ab.castN; if (AIMED.has(ab.def.id)) a.rec.castHits++; } const P = a.def.passive; if (P.icd && u && u.kind === 'agent' && u.team !== a.team && this.time > (a.warpCd || 0)) { a.warpCd = this.time + P.icd; a.warp = this.time + P.dur; this.ev('warp', a); } }
  onAgentHurt(u, src, v, o) {
    src.attackedAlly = this.time; src.attackedNear = { x: u.x, z: u.z }; if (u.channel && (u.channel.k === 'recall' || u.channel.k === 'sabotage' || (u.channel.k === 'revive' && (u.channel.hurt = (u.channel.hurt || 0) + v) > u.maxHp * .16))) this.interrupt(u, src);
    if (u.brain) u.brain.onHurt(src, v, o); this.trackFight(u, src);
  }
  trackFight(u, s) { for (const a of [u, s]) { if (this.time - (a.fightT || -99) > 12) { a.rec.fights++; } a.fightT = this.time; } this.lastFight = this.time; this.fightPos = { x: u.x, z: u.z }; }
  channel(a, k, d, done, cancel, target, o = {}) { if (a.channel) this.interrupt(a); a.channel = { k, t: 0, d, done, cancel, target, ...o }; this.ev('channel', a, { k, d }); this.noise(a, 30, 'canalização'); }
  interrupt(a, by) { const c = a.channel; if (!c) return; a.channel = null; if (c.cancel) c.cancel(); this.ev('interrupt', a, { k: c.k }); if (by && by.rec) by.rec.interrupts++; }
  moveShield(a) { const w = a.shieldW, c = w.col, s = Math.sin(a.yaw), k = Math.cos(a.yaw); c.x = a.x - s * 1.25; c.z = a.z - k * 1.25; c.c = k; c.s = s; c.yaw = a.yaw; c.y0 = a.y; c.y1 = a.y + 2.3; }
  dropShield(a) { const w = a.shieldW; if (!w) return; a.shieldW = null; const D = this.map.col.dyn, i = D.indexOf(w.col); if (i >= 0) D.splice(i, 1); this.ev('shielddown', a); }
  endMecha(a) { if (!a.mecha) return; a.mecha = null; a.weapon = a.weaponBase; a.radius = MOVE.radius; a.height = MOVE.height; a.ammo = this.magOf(a); a.hp = Math.max(a.hp, a.maxHp * .25); this.ev('mechaend', a); this.ev('explosion', null, { x: a.x, y: a.y + 1, z: a.z, r: 2, kind: 'puff' }); }

  cast(a, i, aim) {
    const ab = a.abilities[i]; if (!ab || a.fx.stun || a.channel || a.fx.spectral || a.mantle || a.lockT > 0 || a.fuse || (a.zero && ab.def.id !== 'zero')) return false;
    if (a.mecha && i !== 3) { if (i === 0 && a.mecha.stomp <= 0) { a.mecha.stomp = 5; this.ev('slam', a, { r: 6 }); splash(this, a.x, a.y + 1, a.z, 6, 90 + a.stats.ap * .5, { src: a, type: 'ability', ab: 'mecha' }, .4, u => { if (u.kind === 'agent') { const dx = u.x - a.x, dz = u.z - a.z, d = Math.hypot(dx, dz) || 1; knock(u, dx / d * 7, dz / d * 7, 6, .4); } }); return true; } return false; }
    if (ab.rank <= 0 || a.fx.silence || (ab.cd > 0 && !(ab.def.id === 'mecha' && a.mecha))) return false;
    if (a.ride) { a.ride = null; } aim = aim || makeAim(a); const dunes = ab.def.id === 'dunes' && a.dunes, stealthOk = ['cloak', 'blink', 'spectral'].includes(ab.def.id); const first = ab.castN; ab.castN = ++this.nid; const r = CAST[ab.def.id](this, a, ab, aim);
    if (r === false || r === 'end') { ab.castN = first; return r === 'end'; } if (!dunes && AIMED.has(ab.def.id)) a.rec.casts++; if (!stealthOk && ab.def.id !== 'mooncard' && ab.def.id !== 'decoy') this.breakStealth(a);
    if (r !== 'keep') ab.cd = abVal(ab.def.cd, ab.rank) * (1 - a.stats.cdr); if (a.def.id === 'otto') for (const q of a.abilities) if (q !== ab && q.cd > 0) q.cd = Math.max(0, q.cd - 1.2);
    if (!a.channel) a.act = a.act && a.act.k === 'slam' && a.act.t === this.time ? a.act : { k: 'cast', t: this.time, n: i, id: ab.def.id }; a.lastCast = this.time; this.ev('cast', a, { i, id: ab.def.id }); if (ab.def.id !== 'cloak') this.noise(a, i === 3 ? 70 : 32, 'habilidade'); return true;
  }
  useItem(a, n) { const act = a.items.filter(i => ITEM[i].act)[n]; if (!act || a.fx.stun || (a.itemCd[act] || 0) > this.time) return false; ACTIVE[ITEM[act].act](this, a, makeAim(a)); a.itemCd[act] = this.time + ITEM[act].cd * (1 - a.stats.cdr); this.ev('item', a, { id: act }); return true; }

  stepAgent(a, dt) {
    const inp = a.input;
    if (!a.alive) { a.respawnT -= dt; if (a.respawnT <= 0 && !a.reviving) this.respawn(a); return; }
    a.gold += ECON.passive * dt; a.totalGold += ECON.passive * dt; if (a.level < 30) { a.xp += ECON.passive * .6 * dt; if (a.xp >= XP[a.level + 1]) this.gain(a, 0, '', .01); }
    tickStatus(this, a, dt); if (!a.alive) return;
    // Regeneração, fonte e buffs de equipe
    const T = this.teams[a.team]; let rg = a.stats.regen; const sp = this.map.spawns[a.team]; a.atFountain = dist2(a.x, a.z, sp.x, sp.z) < this.map.fountainR; if (a.atFountain) rg += a.maxHp * .16; if (a.pas.ooc && this.time - a.lastHurt > 5) rg += a.maxHp * .025; if (T.buffs.serpente > this.time) rg += a.maxHp * .009; if (this.time - a.lastHurt > 12) rg += a.maxHp * .004;
    if (a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + rg * dt * (1 - a.fx.antiheal));
    // Proteção da base: invasor na fonte adversária é ferido
    const es = this.map.spawns[1 - a.team]; if (dist2(a.x, a.z, es.x, es.z) < this.map.fountainR) { a.hp -= a.maxHp * .3 * dt; if (a.hp <= 0) { a.hp = 0; this.kill(a, null, {}); return; } }
    for (const b of a.abilities) if (b.cd > 0) b.cd = Math.max(0, b.cd - dt);
    if (a.mecha) { a.mecha.stomp -= dt; if (this.time > a.mecha.until) this.endMecha(a); } if (a.duel && this.time > a.duel.until) a.duel = null; if (a.dunes && this.time > a.dunes.until) { a.dunes = null; a.abilities[3].cd = abVal(a.def.abilities[3].cd, a.abilities[3].rank) * (1 - a.stats.cdr); } if (a.inv && this.time > a.inv.until) { a.inv = null; a.abilities[3].cd = 12; }
    if (a.zero && (this.time > a.zero.until || a.zero.hp <= 0 || a.fx.stun)) endZero(this, a, a.zero.hp <= 0 ? 'break' : 'time'); if (a.fuse) stepFuse(this, a); a.inDim = a.dimZ && this.time < a.dimZ.until && dist2(a.x, a.z, a.dimZ.x, a.dimZ.z) < a.dimZ.r ? a.dimZ : null;
    if (a.shieldW) { if (this.time > a.shieldW.until) this.dropShield(a); else this.moveShield(a); }
    // Canalizações
    if (a.channel) { const c = a.channel; c.t += dt; if (a.fx.stun || (c.k !== 'piercer' && !c.free && (Math.hypot(inp.mx, inp.mz) > .3 && c.t > .3 || inp.jump || inp.dash)) || (c.k === 'sabotage' && !(c.target.alive && dist2(a.x, a.z, c.target.x, c.target.z) < 4.6))) this.interrupt(a); else if (c.t >= c.d) { a.channel = null; c.done(); } }
    if (inp.recall && !a.channel && !a.atFountain && a.grounded && !a.fx.silence && this.time - a.lastAgentHit > 1.5) this.channel(a, 'recall', 5, () => { this.ev('recall', a); a.x = sp.x + (a.team ? -1 : 1) * 2; a.y = sp.y + .1; a.z = sp.z + (a.idx - 2.5) * 1.6; a.vx = a.vy = a.vz = 0; a.plat = null; this.ev('recallend', a); });
    if (inp.cast >= 0) this.cast(a, inp.cast, inp.castAim); if (inp.item >= 0) this.useItem(a, inp.item);
    if (inp.interact) this.interact(a);
    const px = a.x, pz = a.z; stepMovement(this, a, dt); a.rec.dist += Math.min(2, Math.hypot(a.x - px, a.z - pz)); a.moved = Math.hypot(a.x - px, a.z - pz) / dt;
    updateWeapon(this, a, dt); tickSwing(this, a, dt);
    // Investidas com dano ao longo do trajeto
    if (a.sweep) { if (this.time > a.sweep.until) a.sweep = null; else this.near(a.x, a.z, 2, u => { const w = a.sweep; if (u.team !== a.team && u.alive && u.targetable && !w.done.has(u.id) && Math.hypot(u.x - a.x, u.z - a.z) < 1.5 + u.radius && Math.abs(u.y - a.y) < 2.4) { w.done.add(u.id); damage(this, u, w.v, { src: a, type: 'ability', ab: w.ab.def.id }); this.abilityHit(a, w.ab, u); } }); }
    if (a.chargeS) { const c = a.chargeS; c.t -= dt; if (!c.carry) this.near(a.x, a.z, 2, u => { if (!c.carry && u.team !== a.team && u.alive && (u.kind === 'agent' || u.kind === 'mob' || u.kind === 'troop') && u.targetable && Math.hypot(u.x - a.x - c.dx, u.z - a.z - c.dz) < 1.3 + u.radius && Math.abs(u.y - a.y) < 2) { damage(this, u, c.dmg, { src: a, type: 'ability', ab: 'charge' }); this.abilityHit(a, c.ab, u); if (u.kind === 'agent' && u.alive) { c.carry = u; } else knock(u, c.dx * 8, c.dz * 8, 3); } }); if (c.carry && c.carry.alive) { const u = c.carry; u.x = a.x + c.dx * 1.2; u.z = a.z + c.dz * 1.2; u.y = a.y; u.vx = a.vx; u.vz = a.vz; u.vy = 0; addStatus(this, u, 'slow', .4, .3, a); } if (a.wallT > .1 || (Math.hypot(a.vx, a.vz) < 8 && c.t > 0)) { if (c.carry && c.carry.alive) { addStatus(this, c.carry, 'stun', c.ab.def.stun, 1, a); damage(this, c.carry, c.dmg * .5, { src: a, type: 'ability', ab: 'charge' }); this.ev('slam', a, { r: 3 }); } c.t = 0; a.force = null; } if (c.t <= 0) { if (c.carry && c.carry.alive && c.carry.fx.stun === false) knock(c.carry, c.dx * 9, c.dz * 9, 4); a.chargeS = null; } }
    // Passos audíveis
    if (a.grounded && !a.crouch && a.moved > 3) { a.stepT -= dt * a.moved; if (a.stepT <= 0) { a.stepT = 2.3; if (!(a.quietT > this.time)) this.noise(a, 9 + a.sprint * 9, 'passos'); this.ev('step', a, {}); } }
    // Histórico para o Relojoeiro (e atraso perceptivo dos bots)
    a.histT -= dt; if (a.histT <= 0) { a.histT = .1; a.hist.push({ t: this.time, x: a.x, y: a.y, z: a.z, hp: a.hp, vx: a.vx, vz: a.vz }); if (a.hist.length > 46) a.hist.shift(); }
    if (this.time - (a.goldLogT || -30) >= 30) { a.goldLogT = this.time; a.rec.goldLog.push(Math.round(a.totalGold)); }
    // Aura do Ferreiro
    if (a.def.id === 'magnus' && this.tickN % 15 === 0) this.near(a.x, a.z, 14, u => { if (u.kind === 'agent' && u.team === a.team && u !== a && u.alive && dist2(a.x, a.z, u.x, u.z) < 14) addStatus(this, u, 'armor', 1, 13, a, { id: 'temper' }); });
    if (a.thermalT > this.time && this.tickN % 8 === 0) { a.thermalSet = new Set(); this.near(a.x, a.z, a.thermalR, u => { if (u.kind === 'agent' && u.team !== a.team && u.alive && !u.fx.spectral && dist2(a.x, a.z, u.x, u.z) < a.thermalR) a.thermalSet.add(u.id); }); } else if (a.thermalSet && !(a.thermalT > this.time)) a.thermalSet = null;
    inp.jump = inp.dash = inp.reload = inp.melee = inp.interact = inp.recall = false; inp.cast = -1; inp.item = -1; inp.castAim = null;
  }
  // Interação contextual: trem, tirolesa, trilho aéreo, plataformas.
  interactable(a) {
    if (!a.alive || a.ride || a.channel) return null; const t = this.train.sabotageTarget(a); if (t) return { k: 'sabotage', t, label: t.sub === 'cannon' ? 'Sabotar canhão' : 'Sabotar motor' }; if (this.transportOff) return null;
    for (const z of this.map.ziplines) for (const e of [0, 1]) { const p = e ? z.b : z.a; if (dist2(a.x, a.z, p.x, p.z) < 3 && Math.abs(a.y + 2.3 - p.y) < 2.8) return { k: 'zip', z, e, label: 'Usar tirolesa' }; }
    if (this.time - a.lastAgentHit > 2.5) for (const l of ['top', 'mid', 'bot']) { const q = this.map.skyrails[l].project(a.x, a.z, {}); if (q.off < 4.5 && q.y - a.y < 11 && q.y - a.y > .5) { const R = this.railRange(l, a.team); if (q.d >= R[0] - 3 && q.d <= R[1] - 12 * (a.team ? 0 : 1) && q.d >= R[0] + 12 * (a.team ? 1 : 0) - 3) return { k: 'rail', lane: l, d: q.d, label: 'Trilho aéreo' }; } }
    return null;
  }
  interact(a, o = {}) {
    const t = o.t || this.interactable(a); if (!t) return false; if (t.k === 'sabotage') { this.channel(a, 'sabotage', t.t.sub === 'cannon' ? 2.4 : 3.6, () => this.train.sabotage(a, t.t), null, t.t); return true; }
    if (t.k === 'zip') { startRide(this, a, { kind: 'zip', zip: t.z, d: t.e ? t.z.len : 0, dir: t.e ? -1 : 1 }); return true; }
    const p = this.map.skyrails[t.lane].at(t.d, {}), f = -Math.sin(a.yaw) * p.dx - Math.cos(a.yaw) * p.dz, R = this.railRange(t.lane, a.team); let dir = o.dir || (f >= 0 ? 1 : -1); if (dir > 0 && t.d > R[1] - 4) dir = -1; if (dir < 0 && t.d < R[0] + 4) dir = 1; startRide(this, a, { kind: 'rail', lane: t.lane, d: clamp(t.d, R[0], R[1]), dir, stop: o.stop }); return true;
  }
  stepPads() { if (this.transportOff) return; for (const p of this.map.pads) for (const a of this.agents) if (a.alive && a.grounded && Math.abs(a.x - p.x) < 1.5 && Math.abs(a.z - p.z) < 1.5 && Math.abs(a.y - p.y) < 1.2 && this.time - (a.padT || -9) > 1.2) { a.padT = this.time; const dx = p.to.x - p.x, dz = p.to.z - p.z, dy = p.to.y - p.y, up = Math.max(p.to.y, p.y) + 3.2, vy = Math.sqrt(2 * MOVE.gravity * (up - a.y)), T = vy / MOVE.gravity + Math.sqrt(2 * (up - p.to.y) / MOVE.gravity); a.vy = vy; a.vx = (p.to.x - a.x) / T; a.vz = (p.to.z - a.z) / T; a.grounded = false; a.plat = null; a.dashT = 0; a.force = { t: T * .92, vx: a.vx, vz: a.vz, keep: .7 }; a.dbl = true; this.ev('pad', a, { p }); } }

  // ---------- mortes e recompensas ----------
  kill(u, src, o) {
    if (!u.alive) return; u.alive = false; u.deadAt = this.time; const ag = src && src.kind === 'agent' ? src : null;
    if (u.kind === 'agent') return this.killAgent(u, src, o); u.removed = true;
    if (u.kind === 'troop') {
      let v = ECON.troop[u.type] * (1 + this.time / 60 * .03), near = []; this.near(u.x, u.z, ECON.troopRadius, a => { if (a.kind === 'agent' && a.alive && a.team !== u.team && dist2(a.x, a.z, u.x, u.z) < ECON.troopRadius) near.push(a); });
      if (ag) { this.gain(ag, v * ECON.lastHitShare, 'tropa'); ag.rec.troops++; if (ag.def.id === 'vera') for (const b of ag.abilities) b.cd = Math.max(0, b.cd - 1); } const sh = v * (ag ? 1 - ECON.lastHitShare : .85) * (1 + .22 * Math.max(0, near.length - 1)) / Math.max(1, near.length); for (const a of near) this.gain(a, sh, '', sh * 1.25);
      if (u.T.boom && ag && !u.arm) { const T = u.T; this.after(.12, () => { splash(this, u.x, u.y + .6, u.z, T.boom, u.dmg * .8, { src: ag, type: 'barrel' }, .45); this.ev('explosion', null, { x: u.x, y: u.y + .6, z: u.z, r: T.boom, kind: 'cannon' }); }); }
    } else if (u.kind === 'mob') { const c = u.camp, k = ECON.camp[c.tier] * (1 + this.time / 60 * .035) / c.total; if (ag) { this.gain(ag, k * .75, 'fera'); if (c.alive.filter(m => m.alive).length === 0) ag.rec.camps++; this.near(u.x, u.z, 25, a => { if (a.kind === 'agent' && a.alive && a.team === ag.team && a !== ag) this.gain(a, k * .4, ''); }); } }
    else if (u.kind === 'structure') this.killStructure(u, src);
    else if (u.kind === 'boss') { const tm = ag ? ag.team : [...u.hitBy.keys()].map(i => this.agents.find(a => a.id === i)).filter(Boolean)[0]?.team ?? 0; this.bossReward(u, tm, ag); }
    else if (u.kind === 'train') { if (u.sub === 'cannon') { u.targetable = false; if (ag) this.gain(ag, 90, 'canhão'); } else if (ag) for (const a of this.agents) if (a.team === ag.team) this.gain(a, 90, 'locomotiva'); }
    else if (u.kind === 'summon' && ag && (u.sub === 'turret')) this.gain(ag, 25, 'torreta');
    this.ev('death', u, { by: src, type: o && o.type });
  }
  killAgent(u, src, o = {}) {
    const E = ECON; u.rec.deaths++; u.hp = 0; u.respawnT = u.respawnD = RESPAWN(u.level, this.time); u.channel && this.interrupt(u, src); this.dropShield(u); if (u.mecha) this.endMecha(u); u.alive = false; u.statuses = []; u.fx = BASE_FX; u.shields = []; u.ride = u.force = u.mantle = u.ledge = u.sweep = u.chargeS = u.duel = u.dunes = u.inv = u.inDim = null; if (u.zero) endZero(this, u, 'time'); if (u.fuse) { u.fuse.hz.until = 0; u.fuse = null; } if (u.dimZ) { u.dimZ.until = 0; u.dimZ = null; } u.warp = 0; u.sliding = false; u.dashT = 0; u.furyT = u.overT = u.thermalT = 0;
    let killer = src && src.kind === 'agent' ? src : null; const helpers = [];
    if (!killer) { let bt = -1; for (const [id, t] of u.hitBy) if (this.time - t < 12 && t > bt) { const a = this.agents.find(q => q.id === id); if (a && a.team !== u.team) { bt = t; killer = a; } } }
    for (const [id, t] of u.hitBy) if (this.time - t < 11) { const a = this.agents.find(q => q.id === id); if (a && a !== killer && a.team !== u.team) helpers.push(a); }
    if (killer && killer.healedBy) for (const [id, t] of killer.healedBy) if (this.time - t < 8) { const a = this.agents.find(q => q.id === id); if (a && a !== killer && !helpers.includes(a)) helpers.push(a); }
    u.hitBy.clear(); const slump = Math.max(WANTED.slumpMin, Math.pow(WANTED.slump, Math.max(0, (u.dstreak || 0) - 1))), v = (E.kill + u.level * E.killPerLevel) * slump, streak = u.streak, price = this.wantedPrice(u); u.streak = 0; u.dstreak = (u.dstreak || 0) + 1; const wl = u.wanted; u.wanted = 0; u.price = 0;
    const alone = !this.agents.some(a => a.team === u.team && a !== u && a.alive && dist2(a.x, a.z, u.x, u.z) < 35); if (alone) u.rec.soloDeaths++; u.rec.deathLog.push({ t: this.time, x: u.x, z: u.z, by: killer ? killer.def.id : src ? src.kind2 || src.sub || src.type || src.kind : 'ambiente', alone, n: helpers.length + 1, zone: this.map.zoneAt(u.x, u.z).name });
    if (killer) {
      killer.rec.kills++; killer.streak++; killer.dstreak = 0; killer.rec.bestStreak = Math.max(killer.rec.bestStreak, killer.streak); this.teams[killer.team].kills++; let b = v; if (!this.firstBlood) { this.firstBlood = true; b += E.firstBlood; } if (u.bounty && u.bounty.by === killer && this.time < u.bounty.until + .5) b += 80 + killer.level * 4;
      const lvl = clamp(1 + (u.level - killer.level) * .06, .6, 1.5); this.gain(killer, b * (helpers.length ? .8 : 1), 'eliminação', b * lvl); for (const h of helpers) { h.rec.assists++; this.gain(h, v * E.assist / Math.sqrt(helpers.length), 'assistência', v * .6 / Math.sqrt(helpers.length)); } for (const m of this.agents) if (m.team === killer.team && m !== killer && !helpers.includes(m)) this.gain(m, v * E.killTeam, '', v * E.killTeam);
      if (price > 0) { // Recompensa do cartaz: cresce com emboscada coordenada e é dividida entre os envolvidos
        const P = Math.round(price * (1 + WANTED.ambush * Math.min(3, helpers.length)) / 5) * 5, k = helpers.length ? 1 - WANTED.helperShare : 1; this.gain(killer, P * k, 'procurado', P * k * .5); for (const h of helpers) this.gain(h, P * (1 - k) / helpers.length, 'procurado', P * (1 - k) * .5 / helpers.length); killer.rec.wanted += P * k; this.emit('wanted_claim', { u, killer, helpers, price: P, level: wl });
      }
      for (const a of [killer, ...helpers]) { if (a.pas.refresh) for (const b2 of a.abilities) b2.cd *= .75; if (a.def.id === 'kai') a.abilities[2].cd = 0; } killer.rec.killLog.push({ t: this.time, who: u.def.id, x: u.x, z: u.z });
    }
    this.emit('kill', { u, killer, src, helpers, ab: o.ab, type: o.type, streak, multi: killer ? this.multi(killer) : 0, first: killer && this.teams[0].kills + this.teams[1].kills === 1, x: u.x, z: u.z }); this.ev('death', u, { by: src });
  }
  // Cartaz de “Procurado”: só muda o prêmio, nunca os atributos ou a visibilidade do alvo.
  wantedPrice(a) {
    const mean = this.agents.reduce((s, q) => s + (q === a ? 0 : q.totalGold), 0) / Math.max(1, this.agents.length - 1), lead = this.time > WANTED.leadFrom ? a.totalGold / Math.max(1, mean) - 1 : 0; const L = (arr, v) => arr.filter(x => v >= x).length; a.lead = lead;
    const n = Math.max(L(WANTED.streak, a.streak), L(WANTED.lead, lead)); a.wantedNext = n; return n ? Math.min(WANTED.max, WANTED.min + Math.max(0, a.streak - WANTED.streak[0] + 1) * WANTED.perStreak + Math.max(0, lead - WANTED.lead[0]) * WANTED.leadGold + this.time / 60 * 3) : 0;
  }
  stepWanted() { this.meanLv = this.agents.reduce((s, a) => s + a.level, 0) / Math.max(1, this.agents.length); for (const a of this.agents) { if (!a.alive) continue; const p = this.wantedPrice(a), n = a.wantedNext; a.price = Math.round(p / 5) * 5; if (n > (a.wanted || 0)) { const first = !a.wanted; a.wanted = n; this.emit('wanted', { u: a, level: n, price: a.price, first, lead: a.streak < WANTED.streak[0] }); } else a.wanted = n; } }
  multi(k) { k.mk = this.time - (k.mkT || -99) < 9 ? (k.mk || 1) + 1 : 1; k.mkT = this.time; return k.mk; }
  killStructure(u, src) {
    u.col.off = true; const tm = 1 - u.team, g = ECON.structure[u.kind2]; this.teams[u.team].structsLost++; for (const a of this.agents) if (a.team === tm) { const n = dist2(a.x, a.z, u.x, u.z) < 45; this.gain(a, g * (n ? 1 : .5), n ? 'estrutura' : ''); if (n) { a.rec.objectives++; a.rec.structKills++; } }
    const nx = this.structs.filter(s => s.team === u.team && s.alive && (s.lane === u.lane || s.tier > 2)); for (const s of nx) s.fortify = this.time + 7;
    this.emit('structure', { u, team: u.team, lane: u.lane, kind: u.kind2, name: STRUCTS[u.kind2].name, by: src }); if (u.kind2 === 'core') this.finish(tm);
  }
  bossReward(u, tm, ag) {
    for (const a of this.agents) if (a.team === tm) { this.gain(a, ECON.boss * .6 + (dist2(a.x, a.z, u.x, u.z) < 40 ? ECON.boss * .4 : 0), 'chefe'); if (dist2(a.x, a.z, u.x, u.z) < 40) a.rec.objectives++; }
    if (u.sub === 'colosso') this.teams[tm].buffs.colosso = this.time + 160; else { this.teams[tm].buffs.serpente = this.time + 160; this.teams[tm].revive = true; } const stolen = ag && [...u.hitBy.entries()].filter(([, t]) => this.time - t < 12).map(([i]) => this.agents.find(a => a.id === i)).filter(a => a && a.team !== tm).length >= 2; this.emit('boss_dead', { boss: u.sub, team: tm, by: ag, stolen, name: u.B.name });
  }
  // Bênção da Serpente: uso único coletivo que corta pela metade os renascimentos em curso.
  useRevive(team) { const T = this.teams[team]; const dead = this.agents.filter(a => a.team === team && !a.alive); if (!T.revive || !dead.length) return false; T.revive = false; for (const a of dead) a.respawnT *= .4; this.emit('serpent_bless', { team, n: dead.length }); return true; }
  respawn(a, at, hp = 1) { const s = at || { x: this.map.spawns[a.team].x + (a.team ? -1 : 1) * 1.5, y: this.map.spawns[a.team].y + .2, z: this.map.spawns[a.team].z + (a.idx - 2.5) * 2.2 }; a.alive = true; a.x = s.x; a.y = s.y; a.z = s.z; a.vx = a.vy = a.vz = 0; a.hp = a.maxHp * hp; a.ammo = this.magOf(a); a.stam = a.stats.stamina; a.reloadT = 0; a.grounded = true; a.hist.length = 0; a.plat = null; a.respawnT = 0; a.bornAt = this.time; if (!at) a.yaw = a.team ? Math.PI / 2 : -Math.PI / 2; addStatus(this, a, 'invuln', at ? 1.2 : 2, 1, a); this.ev('respawn', a, {}); if (a.brain) a.brain.onRespawn(); }
  finish(team) { if (this.over) return; this.over = true; this.winner = team; this.endAt = this.time; this.emit('end', { team }); }

  // Visão coletiva: o que aparece no minimapa de cada time (vale igualmente para humano e bots).
  updateVision() {
    for (const u of this.agents) {
      if (!u.alive) continue; const e = 1 - u.team; let seen = u.fx.reveal; if (u.fx.spectral) continue; const st = u.fx.stealth, bush = this.map.inBush(u.x, u.z) && this.time - u.lastShot > 1.2;
      if (!seen) this.near(u.x, u.z, 46, q => {
        if (seen || q.team !== e || !q.alive) return; const d = dist2(q.x, q.z, u.x, u.z);
        if (q.kind === 'agent') { if (st ? d > 3.5 : bush && d > 8) return; if (q.brain) { const m = q.brain.per.seen.get(u.id); if (m && m.vis) seen = true; } else if (q.human && this.humanSees) seen = this.humanSees(q, u); }
        else if (!st && !bush && ((q.kind === 'troop' && d < 21) || (q.kind === 'structure' && d < 36) || (q.kind === 'train' && d < 28 && q.targetable) || (q.sub === 'turret' && d < 24))) seen = this.map.col.los(q.x, q.y + Math.min(6, q.height), q.z, u.x, u.y + 1.4, u.z, e);
      });
      if (!seen && !st) for (const b of this.beacons) if (b.team === e && dist2(b.x, b.z, u.x, u.z) < 48) seen = true;
      if (!u.seenBy) u.seenBy = [-99, -99]; if (seen) { u.seenBy[e] = this.time; u.lastSeen = { x: u.x, z: u.z, y: u.y, t: this.time }; }
    }
  }
  tick(dt) {
    if (this.over) { this.overT = (this.overT || 0) + dt; if (this.overT > 8) return; }
    this.time += dt; this.tickN++; this.rebuildHash(); const t = this.time;
    if (this.timers.length) { const due = []; for (let i = this.timers.length - 1; i >= 0; i--) if (this.timers[i].at <= t) { due.push(this.timers[i]); this.timers.splice(i, 1); } due.sort((a, b) => a.at - b.at); for (const d of due) d.fn(); }
    if (!this.worn && t >= WEAR.from) { this.worn = true; this.emit('wear', {}); }
    if (!this.over && t >= this.nextWave) { this.nextWave += WAVE.every; spawnWave(this); }
    this.nav.update(3); if (this.tickN % 8 === 0) this.updateVision(); if (this.tickN % 30 === 0) this.stepWanted(); for (const T of this.teams) if (T.mind && (this.tickN + T.id * 7) % 15 === 0) T.mind.update(dt * 15);
    this.stepLifts(dt); this.train.step(dt); this.mapEvents.step(dt); stepBosses(this, dt); stepCamps(this, dt); stepPickups(this, dt); this.stepPads();
    // A ordem se inverte a cada passo: nenhuma equipe age sempre primeiro
    const rev = this.tickN & 1, A = this.agents, U = this.units, nU = U.length; for (let j = 0; j < A.length; j++) { const a = A[rev ? A.length - 1 - j : j]; if (a.brain) a.brain.update(dt); this.stepAgent(a, dt); }
    for (let j = 0; j < nU; j++) {
      const u = U[rev ? nU - 1 - j : j]; if (!u.alive) continue; if (u.kind === 'agent') continue; if (u.statuses.length || u.shields.length) { tickStatus(this, u, dt); if (!u.alive) continue; } if (u.push) { stepPush(this, u, dt); continue; }
      if (u.kind === 'troop') stepTroop(this, u, dt); else if (u.kind === 'structure') stepStructure(this, u, dt); else if (u.kind === 'mob') stepMob(this, u, dt);
      else if (u.kind === 'summon') { if (t > u.until || !u.owner) { this.expire(u); continue; } u.thinkT -= dt; if (u.thinkT <= 0) { const d = Math.max(dt, u.every || dt); u.thinkT = u.every; u.think(u, d); } }
    }
    for (let i = this.zones.length - 1; i >= 0; i--) { const z = this.zones[i]; if (z.follow) { if (!z.follow.alive) z.until = t; else { z.x = z.follow.x; z.y = z.follow.y; z.z = z.follow.z; } } if (z.move) z.move(z, clamp((t - z.t0) / z.dur, 0, 1)); z.acc += dt; if (z.acc >= .25) { z.acc -= .25; if (z.tick) z.tick(z); } if (t >= z.until) { this.zones.splice(i, 1); if (z.end) z.end(z); this.ev('zoneend', null, { z }); } }
    stepProjectiles(this, dt); if (this.hazards.length) this.hazards = this.hazards.filter(h => h.until > t); if (this.sticky.length) this.sticky = this.sticky.filter(h => h.until > t);
    if (this.tickN % 30 === 0) { for (const d of this.map.destructibles) if (d.dead && t > d.t && !this.agents.some(a => a.alive && dist2(a.x, a.z, d.x, d.z) < 4)) { d.dead = false; d.hp = d.maxHp; d.col.off = false; if (d.node) this.setupNode(d); this.ev('restored', null, { d }); } }
    if (this.units.some(u => u.removed)) this.units = this.units.filter(u => !u.removed);
  }
}
export { TEAMS, damage, heal, weaponStats, Path };
