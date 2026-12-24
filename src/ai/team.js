// Mente coletiva: quadro-negro compartilhado por comunicação. Guarda o que o time viu,
// mapa de influência, estado das rotas, planos propostos, hábitos inimigos e pedidos do jogador.
import { clamp, dist2 } from '../core/math.js';
import { LANES, LANE_SHORT } from '../world/terrain.js';
import { pickLine } from '../data/chat.js';
import { BOSSES } from '../data/config.js';

const IC = 25, IW = 32;
export const power = a => (.35 + .65 * (a.hp / a.maxHp)) * (1 + a.level * .055 + a.items.length * .05) * (a.mecha ? 1.4 : 1);
export class TeamMind {
  constructor(sim, team) {
    this.sim = sim; this.team = team; this.intel = new Map(); this.foe = new Float32Array(IW * IW); this.ally = new Float32Array(IW * IW); this.lanes = {}; this.goals = new Map(); this.plan = null; this.orders = []; this.chatT = 0; this.keyT = {}; this.pending = [];
    this.habits = { ambush: new Map(), solo: new Map(), healer: new Map(), far: new Map(), spirit: 0, bullet: 0, grouped: {}, groupLane: null }; this.lastPlan = -60; this.deadFoes = 0; for (const l of LANES) this.lanes[l] = { ally: 0, foe: 0, front: .5, foes: 0, allies: 0, mine: null, theirs: null, threat: 0 };
    this.assign = new Map(); this.introDone = false; this.trainVote = null; this.boss = {};
  }
  get mates() { return this.sim.agents.filter(a => a.team === this.team); }
  get foes() { return this.sim.agents.filter(a => a.team !== this.team); }
  get bots() { return this.mates.filter(a => a.brain); }
  // Fração de avanço 0 (nossa base) → 1 (base deles)
  prog(l, d) { const f = d / this.sim.map.lanes[l].length; return this.team ? 1 - f : f; }
  laneAt(l, f) { const p = this.sim.map.lanes[l]; return p.at((this.team ? 1 - f : f) * p.length, {}); }
  assignLanes() {
    const B = this.bots.slice(), rng = this.sim.rng, W = { top: a => (a.def.role === 'atirador' ? 2 : a.def.role === 'recon' ? 1.4 : 0) + (a.def.id === 'kai' ? 1 : 0), mid: a => (['tanque', 'duelista', 'suporte'].includes(a.def.role) ? 1.5 : 0), bot: a => (['assassino', 'controle', 'especialista'].includes(a.def.role) ? 1.7 : 0) };
    const slots = ['top', 'mid', 'bot', 'mid', 'top', 'bot']; const hum = this.mates.find(a => !a.brain); const open = hum ? slots.slice(0, 5) : slots; if (hum) this.humanLane = 'bot';
    for (const s of open) { let b = null, bs = -9; for (const a of B) { const v = W[s](a) + rng.next() * .9; if (v > bs) { bs = v; b = a; } } if (!b) break; this.assign.set(b.id, s); B.splice(B.indexOf(b), 1); }
    for (const b of this.bots) if (!this.assign.has(b.id)) this.assign.set(b.id, 'mid');
  }
  cell(x, z) { return clamp(Math.floor((z + 400) / IC), 0, IW - 1) * IW + clamp(Math.floor((x + 400) / IC), 0, IW - 1); }
  stamp(G, x, z, v) { const i = (x + 400) / IC - .5, j = (z + 400) / IC - .5, i0 = Math.floor(i), j0 = Math.floor(j); for (let b = j0 - 1; b <= j0 + 2; b++) for (let a = i0 - 1; a <= i0 + 2; a++) if (a >= 0 && b >= 0 && a < IW && b < IW) { const d = Math.hypot(a - i, b - j); if (d < 2) G[b * IW + a] += v * (1 - d / 2); } }
  danger(x, z) { const c = this.cell(x, z); return Math.max(0, this.foe[c] - this.ally[c] * .55); }
  update(dt) {
    const s = this.sim, t = s.time, me = this.team; if (!this.introDone) { this.introDone = true; this.assignLanes(); this.bots.forEach((a, i) => { if (i < 3) this.say(a, 'start', { l: LANE_SHORT[this.assign.get(a.id)] }, 2 + i * 2.4); }); const h = this.mates.find(a => !a.brain); if (h && this.bots[3]) this.say(this.bots.find(a => this.assign.get(a.id) === this.humanLane) || this.bots[3], 'lanehuman', { n: h.name, l: LANE_SHORT[this.humanLane] }, 9.5); }
    for (let i = this.pending.length - 1; i >= 0; i--) if (t >= this.pending[i].at) { const p = this.pending[i]; this.pending.splice(i, 1); p.fn(); }
    // Informação de minimapa: só entra o que algum aliado, tropa, torre ou sensor enxergou
    for (const f of this.foes) { if (!f.alive) { this.intel.delete(f.id); continue; } if (f.seenBy && t - f.seenBy[me] < .6 && f.lastSeen) this.intel.set(f.id, { u: f, x: f.lastSeen.x, z: f.lastSeen.z, y: f.lastSeen.y, t: f.lastSeen.t }); if (f.lastAssistHeal && t - f.lastAssistHeal < .6 && f.seenBy && t - f.seenBy[me] < 1) this.habits.healer.set(f.id, (this.habits.healer.get(f.id) || 0) + .5); }
    this.deadFoes = this.foes.filter(f => !f.alive).length; this.deadMates = this.mates.filter(f => !f.alive).length;
    this.foe.fill(0); this.ally.fill(0); for (const [, k] of this.intel) { const c = Math.exp(-(t - k.t) / 14); if (c > .08) this.stamp(this.foe, k.x, k.z, 1.1 * c * power(k.u)); } for (const a of this.mates) if (a.alive) this.stamp(this.ally, a.x, a.z, power(a));
    for (const q of s.structs) if (q.alive) this.stamp(q.team === me ? this.ally : this.foe, q.x, q.z, q.team === me ? 1.1 : 1.5); for (const u of s.units) if (u.kind === 'troop' && u.alive && (u.id & 1)) this.stamp(u.team === me ? this.ally : this.foe, u.x, u.z, .16);
    this.updateLanes(); this.updateHabits(dt); if (this.plan) this.updatePlan(); else if (t - this.lastPlan > 9) this.considerPlan(); this.trainLogic(); this.blessLogic(); this.missing();
    this.orders = this.orders.filter(o => o.until > t);
  }
  updateLanes() {
    const s = this.sim, me = this.team, t = s.time;
    for (const l of LANES) {
      const L = this.lanes[l], P = s.map.lanes[l]; L.ally = L.foe = L.siege = 0; let fa = 0, ff = 1; for (const u of s.units) if (u.kind === 'troop' && u.alive && u.lane === l) { const g = this.prog(l, u.d); if (u.team === me) { L.ally++; if (g > fa) fa = g; } else { if (g < .97) L.foe++; if (g < ff) ff = g; } }
      L.fa = fa; L.ff = ff; L.front = L.ally ? fa : Math.min(ff, .5); L.contact = ff - fa; L.mine = s.frontStruct(me, l); L.theirs = s.frontStruct(1 - me, l); L.foes = 0; L.foeList = []; for (const [, k] of this.intel) if (t - k.t < 12) { const q = P.project(k.x, k.z, {}); if (q.off < 34 && this.laneOf(k.x, k.z) === l) { L.foes++; L.foeList.push(k); } }
      L.allies = 0; for (const a of this.mates) if (a.alive && this.laneOf(a.x, a.z) === l) L.allies++;
      // Ameaça: estrutura nossa sob pressão visível
      L.threat = 0; const m = L.mine || s.structs.find(q => q.team === me && q.kind2 === 'generator' && q.alive) || s.structs.find(q => q.team === me && q.kind2 === 'core'); L.target = m; if (m) { const near = L.foeList.filter(k => dist2(k.x, k.z, m.x, m.z) < 48).length; let tr = 0; s.near(m.x, m.z, 30, u => { if (u.team !== me && (u.kind === 'troop' || u.kind === 'train') && u.alive) tr += u.kind === 'train' ? 3 : u.type === 'siege' ? 1.6 : .6; }); const drop = (m.hpPrev || m.hp) - m.hp; m.hpPrev = m.hp; L.threat = clamp(near * .3 + tr * .11 + (drop > 0 ? .35 : 0), 0, 1.7) * (near || drop > 0 || tr > 3 ? 1 : .45); }
    }
  }
  laneOf(x, z) { const id = this.sim.map.zoneAt(x, z).id; return id === 'top' || id === 'mid' || id === 'bot' ? id : null; }
  // Hábitos: padrões observados, com contagem que decai com o tempo.
  updateHabits(dt) {
    const H = this.habits, t = this.sim.time, k = Math.exp(-dt / 240); for (const [i, v] of H.ambush) { v.n *= k; if (v.n < .25) H.ambush.delete(i); }
    for (const [id, i] of this.intel) { if (t - i.t > 1) continue; const deep = this.team ? i.x > 40 : i.x < -40, others = [...this.intel.values()].some(o => o !== i && t - o.t < 6 && dist2(o.x, o.z, i.x, i.z) < 38); H.solo.set(id, clamp((H.solo.get(id) || 0) + (deep && !others ? .035 : -.004), 0, 1)); }
    let gl = null; for (const l of LANES) { H.grouped[l] = (H.grouped[l] || 0) * .97 + (this.lanes[l].foes >= 4 ? .03 : 0); if (H.grouped[l] > .42) gl = l; } H.groupLane = gl;
    H.spirit *= .9995; H.bullet *= .9995;
  }
  noteAmbush(u, x, z, w) { const k = Math.round(x / 14) + ':' + Math.round(z / 14); const h = this.habits.ambush.get(k) || { x, z, n: 0, by: u }; h.n += w; h.x += (x - h.x) * .5; h.z += (z - h.z) * .5; h.t = this.sim.time; h.by = u; h.told = h.told || 0; this.habits.ambush.set(k, h); }
  noteDamage(src, v, far, sp) { this.habits.far.set(src.id, (this.habits.far.get(src.id) || 0) + (far ? v : -v * .4)); if (sp) this.habits.spirit += v; else this.habits.bullet += v; }

  // ---------- Planos coletivos ----------
  considerPlan() {
    const s = this.sim, t = s.time, B = this.bots.filter(b => b.alive), alive = this.mates.filter(a => a.alive).length; if (B.length < 2) return; let lead = null, ls = -1; for (const b of B) { const v = b.brain.p.map * .5 + b.brain.p.coop * .3 + b.brain.p.objective * .4 + (b.brain.p.key === 'lider' ? .5 : 0) + s.rng.next() * .35; if (v > ls) { ls = v; lead = b; } } const D = lead.brain.diff; if (s.rng.next() > .25 + D.coord * .6) { this.lastPlan = t - 4; return; }
    const adv = alive - (6 - this.deadFoes), lvl = B.reduce((q, b) => q + b.level, 0) / B.length, opt = [];
    const e = 1 - this.team, core = s.structs.find(q => q.team === e && q.kind2 === 'core'), gens = s.structs.filter(q => q.team === e && q.kind2 === 'generator' && q.alive);
    if (s.baseOpen(e) && (adv >= 2 || (t > 1500 && adv >= 0) || (gens.length === 0 && adv >= 0))) opt.push({ type: 'finish', v: 1 + adv * .15 + (gens.length ? 0 : .4), u: gens[0] || core, dur: 60, need: 3 });
    for (const k of ['colosso', 'serpente']) { const b = s.bosses[k].unit; if (!b || !b.alive) continue; const need = 4 - (lvl > 13 ? 1 : 0), foeThere = [...this.intel.values()].filter(i => t - i.t < 10 && dist2(i.x, i.z, b.x, b.z) < 70).length; if (alive >= need && lvl >= 7 && (adv >= 1 || t > 900 || this.deadFoes >= 1) && s.train.state !== 'station') opt.push({ type: 'boss', boss: k, v: .62 + adv * .14 - foeThere * .12 + (k === 'serpente' ? .05 : .08) + (lvl - 9) * .015, u: b, dur: 75, need }); }
    if (t > 420) for (const l of LANES) { const L = this.lanes[l]; if (!L.theirs) continue; const v = .42 + adv * .13 + (1 - L.theirs.hp / L.theirs.maxHp) * .28 + L.front * .22 - L.foes * .05 + (t > 1200 ? .12 : 0) + (s.teams[this.team].buffs.colosso > t ? .15 : 0) + (this.habits.groupLane && this.habits.groupLane !== l ? .14 : 0); opt.push({ type: 'siege', lane: l, v, u: L.theirs, dur: 65, need: 3 }); }
    if (!opt.length) { this.lastPlan = t; return; } for (const o of opt) o.v += s.rng.gauss(0, .07 * (1.4 - D.coord)); opt.sort((a, b) => b.v - a.v); const o = opt[0]; if (o.v < .56) { this.lastPlan = t; return; }
    this.plan = { ...o, by: lead, t0: t, until: t + o.dur, members: new Set([lead.id]), state: 'reunir', x: o.u.x, z: o.u.z }; if (o.type === 'siege') { const g = this.laneAt(o.lane, clamp(this.prog(o.lane, s.map.lanes[o.lane].project(o.u.x, o.u.z, {}).d) - .075, .1, .95)); this.plan.gx = g.x; this.plan.gz = g.z; } else if (o.type === 'boss') { const m = this.team ? 1 : -1; this.plan.gx = o.u.hx + m * 26; this.plan.gz = o.u.hz + (o.u.hz < 0 ? 12 : -12); } else { this.plan.gx = o.u.x * .82; this.plan.gz = 0; }
    this.say(lead, o.type === 'finish' ? 'finish' : o.type === 'boss' ? 'bosscall' : 'siege', { b: o.boss && BOSSES[o.boss].name, l: o.lane && LANE_SHORT[o.lane] }); this.lastPlan = t; s.emit('plan', { team: this.team, type: o.type, lane: o.lane, boss: o.boss, by: lead });
  }
  updatePlan() {
    const p = this.plan, s = this.sim, t = s.time; const M = [...p.members].map(i => s.agents.find(a => a.id === i)).filter(a => a && a.alive); const near = M.filter(a => dist2(a.x, a.z, p.gx, p.gz) < 32 || dist2(a.x, a.z, p.x, p.z) < 34).length; const h = this.mates.find(a => !a.brain && a.alive && dist2(a.x, a.z, p.gx, p.gz) < 40); const n = near + (h ? 1 : 0); p.near = n;
    if (p.state === 'reunir' && (n >= p.need || (n >= 2 && t - p.t0 > 24) || (p.type === 'finish' && n >= 2))) { p.state = 'executar'; p.goT = t; }
    let why = null; if (t > p.until + (p.state === 'executar' ? 25 : 0)) why = 'tempo esgotado'; else if (!p.u.alive) why = 'concluído'; else if (p.state === 'reunir' && t - p.t0 > 38) why = 'time não reuniu'; else if (M.length < 2 && t - p.t0 > 14) why = 'poucos aderiram'; else if (this.deadMates >= 3 && this.deadFoes < this.deadMates) why = 'desvantagem numérica'; else if (p.type !== 'finish' && LANES.some(l => this.lanes[l].threat > .9 && this.lanes[l].target && this.lanes[l].target.tier >= 3)) why = 'base ameaçada';
    if (why) { s.emit('plan_end', { team: this.team, type: p.type, why }); if (why === 'concluído' && p.type === 'siege') this.lastPlan = t - 6; else this.lastPlan = t; this.plan = null; }
  }
  trainLogic() {
    const s = this.sim, T = s.train; if (T.state === 'choose' && T.owner === this.team) { const h = this.mates.find(a => !a.brain); if ((!h || h.autopilot) && s.time > T.chooseUntil - 5 && !T.voted) { T.voted = true; const l = T.pickLane(); T.choose(l); } else if (h && !T.said) { T.said = true; const b = this.bots.find(q => q.alive); if (b) this.say(b, 'trainlane', { l: LANE_SHORT[T.pickLane()] }); } } if (T.state !== 'choose') { T.voted = false; T.said = false; }
  }
  blessLogic() { const T = this.sim.teams[this.team]; if (!T.revive) return; const h = this.mates.find(a => !a.brain); const L = this.mates.filter(a => !a.alive && a.respawnT > 12).length; if (L >= 3 || (L >= 2 && LANES.some(l => this.lanes[l].threat > .8 && this.lanes[l].target.tier >= 2))) { if (h && !h.autopilot && !this.blessWait) { this.blessWait = this.sim.time; return; } if (h && !h.autopilot && this.sim.time - this.blessWait < 6) return; if (this.sim.useRevive(this.team)) { const b = this.bots[0]; if (b) this.say(b, 'bless'); } } else this.blessWait = 0; }
  missing() { const s = this.sim, t = s.time; if (t < 150 || t < (this.missT || 0)) return; this.missT = t + 14; const gone = this.foes.filter(f => f.alive && (!this.intel.has(f.id) || t - this.intel.get(f.id).t > 16)); if (gone.length >= 2 && gone.length < 6) { const sp = this.bots.filter(b => b.alive).sort((a, b) => b.brain.p.map - a.brain.p.map)[0]; const last = this.intel.get(gone[0].id); const l = last && this.laneOf(last.x, last.z); if (sp && l) this.say(sp, 'missing', { e: gone[0].def.name, k: gone.length, l: LANE_SHORT[l] }); } }

  // ---------- Comunicação ----------
  say(a, key, vars = {}, delay = 0, o = {}) {
    if (!a || !a.brain) return; const s = this.sim, t = s.time, D = a.brain.diff; if (!o.force) { if (t < this.chatT || t < (a.brain.sayT || 0) || t < (this.keyT[key] || 0) || s.rng.next() > .3 + D.comms * .7) return; }
    this.chatT = t + 1.6; a.brain.sayT = t + 7 + s.rng.next() * 6; this.keyT[key] = t + ({ spotted: 22, kill: 15, nice: 30, push: 40, tower: 10, missing: 40, engage: 18, retreat: 14 }[key] || 12);
    const text = pickLine(s.rng, key, vars), dl = delay + .5 + s.rng.next() * 1.1 + text.length * .012; this.pending.push({ at: t + dl, fn: () => s.emit('chat', { team: this.team, a, text, key }) });
  }
  // Transmite uma observação aos companheiros com atraso e perda de precisão.
  share(a, m) { const s = this.sim, d = .6 + s.rng.next() * .9; this.pending.push({ at: s.time + d, fn: () => { for (const b of this.bots) if (b !== a && b.alive) b.brain.per.note(m.u, m.x + s.rng.gauss(0, 4), m.y, m.z + s.rng.gauss(0, 4), 'comunicacao', .62); } }); }
  order(o) { // comando do jogador humano
    o.t = this.sim.time; o.until = o.t + 28; o.replies = 0; this.orders.push(o); this.bots.forEach((b, i) => { this.pending.push({ at: o.t + .7 + i * .35 + this.sim.rng.next(), fn: () => { if (b.alive) b.brain.considerOrder(o); } }); });
  }
  onEvent(type, d) {
    const s = this.sim, me = this.team, B = this.bots.filter(b => b.alive), R = f => { const L = B.filter(f || (() => true)); return L.length ? s.rng.pick(L) : null; };
    if (type === 'kill') {
      if (d.u.team !== me) { this.intel.delete(d.u.id); if (d.killer && d.killer.team === me) { if (this.foes.every(f => !f.alive)) this.say(R(), 'acekill'); else if (d.killer.brain) this.say(d.killer, 'kill', { e: d.u.def.name }); else if (d.multi >= 2 || s.rng.chance(.35)) this.say(R(), 'nice', { n: d.killer.name }); } }
      else { if (d.killer) { const k = d.killer; const seenBefore = d.u.brain ? d.u.brain.sawAttacker(k) : this.intel.get(k.id) && s.time - this.intel.get(k.id).t < 3; if (!seenBefore || d.helpers.length >= 2) this.noteAmbush(k, k.x, k.z, seenBefore ? .5 : 1); if (d.u.brain && s.rng.chance(.22)) this.pending.push({ at: s.time + 1.5, fn: () => s.emit('chat', { team: me, a: d.u, text: pickLine(s.rng, s.rng.chance(.5) ? 'sorry' : 'revenge', { e: k.def.name }), key: 'sorry' }) }); } }
    } else if (type === 'structure') { const nm = d.name; if (d.team !== me) this.say(R(), 'tower', { l: d.lane ? LANE_SHORT[d.lane] : 'caminho' }, .4); else this.say(R(), 'towerlost', { s: nm, l: d.lane ? LANE_SHORT[d.lane] : 'nossa base' }, .4); }
    else if (type === 'wanted') { if (d.level < 2 && d.price < 220) return; if (d.u.team !== me) this.say(R(b => b.brain.p.aggr > .45), 'wanted', { e: d.u.def.name, k: d.price }); else if (d.u.brain) this.say(d.u, 'wantedme', { k: d.price }); } else if (type === 'wanted_claim') { if (d.killer.team === me && d.killer.brain) this.say(d.killer, 'claimed', { e: d.u.def.name, k: d.price }, .3); } else if (type === 'train_warn') this.say(R(b => b.brain.p.map > .4), 'train'); else if (type === 'event_start') { if (d.k === 'goldrush') this.say(R(), 'gold', { z: d.zone === 'jn' ? 'mata seca' : 'região das dunas' }); if (d.k === 'sandstorm') this.say(R(), 'storm', { z: { jn: 'mata seca', js: 'região das dunas', mid: 'cidade', top: 'área do cânion' }[d.zone] }); }
    else if (type === 'end') { this.say(R(), d.team === me ? 'gg' : 'lose', {}, .5, { force: true }); } else if (type === 'boss_dead') { this.boss[d.boss] = 0; }
  }
}
export { LANE_SHORT, IW, IC };
