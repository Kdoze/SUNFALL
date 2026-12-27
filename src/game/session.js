// Uma partida em andamento: passo fixo de 60 Hz, interpolação, eventos → efeitos/som/interface e resumo final.
import { Sim } from '../sim/match.js';
import { createBrain, createMind, buildRoster } from '../ai/index.js';
import { Player } from './player.js';
import { clamp, clamp01, dist2, yawTo, RNG } from '../core/math.js';
import { AGENT } from '../data/agents.js';
import { DUOS } from '../data/chat.js';
import { ITEM, itemCost, canEquip } from '../data/items.js';
import { current, nextBuy, has, plan } from '../data/builds.js';
import { chooseNext } from '../ai/shopping.js';
const DT = 1 / 60;

export class Session {
  // o: { mode: 'match'|'train'|'watch', agent, team, level, skills, teams, seed, store, input, hud, audio, onEnd }
  constructor(eng, o) {
    this.eng = eng; this.o = o; this.store = o.store; this.input = o.input; this.mode = o.mode; this.seed = o.seed ?? ((Math.random() * 1e9) | 0); const T0 = o.team || 0, nm = this.store.profile.name;
    let roster; if (o.mode === 'train') roster = [{ team: 0, agent: o.agent, name: nm, human: true }, ...(o.dummies || ['atlas', 'silas', 'rose', 'nyx', 'kai', 'magnus']).map((id, i) => ({ team: 1, agent: id, name: 'Boneco ' + (i + 1), human: true, dummy: true }))];
    else { roster = buildRoster({ seed: this.seed, human: o.mode === 'watch' ? null : { agent: o.agent, name: nm }, humanTeam: T0, skills: o.skills || [1, 1], teams: o.teams || null }); if (o.autoplay) for (const r of roster) if (r.human) { r.autopilot = true; r.skill = 2; } }
    this.sim = new Sim(eng.world, { seed: this.seed, roster, createBrain: o.mode === 'train' ? null : createBrain, createMind: o.mode === 'train' ? null : createMind, difficulty: o.level });
    this.me = o.mode === 'watch' ? this.sim.agents[0] : this.sim.agents.find(a => a.human && !(roster[a.slot] || {}).dummy); this.team = this.me.team; this.live = true; this.ui = null; this.acc = 0; this.speed = 1; this.paused = false; this.endT = 0; this.done = false; this.hist = []; this.histT = 0; this.kcam = null; this.slow = 1;
    if (o.mode === 'train') this.setupTraining(o); this.sim.humanSees = (q, u) => this.player.sees(u); eng.sim = this.sim; eng.view.cb = this.store.settings.colorblind; eng.view.attach(this.sim, o.mode === 'watch' ? null : this.me, this.team, this.store.profile); this.player = new Player(this, this.me); if (o.mode === 'watch') { this.player.free = { x: 0, y: 26, z: 60, follow: null }; this.player.auto = true; } else if (o.autoplay) this.player.auto = true;
    const I = this.input; I.enabled = true; I.onAct = (k, dn) => this.act(k, dn); I.onFire = () => { if (this.player.cancelHold()) { this.player.cast = this.lastHold ?? -1; } if (!this.me.alive) this.player.specI++; }; I.onAim = () => { this.player.cancelHold(); if (!this.store.settings.holdAim) this.player.aimTog = !this.player.aimTog; if (!this.me.alive) this.player.specI--; }; this.hud = o.hud || null; this.audio = o.audio || null; if (this.hud) this.hud.attach(this); if (this.audio) this.audio.attach(this); eng.minute = 0; eng.eclipse = 0; this.voices(); this.buyT = 1; this.queue = [];
  }
  setupTraining(o) {
    const s = this.sim; s.nextWave = 1e9; s.mapEvents.next = 1e9; s.train.next = 1e9; s.bosses.colosso.next = s.bosses.serpente.next = 1e9; for (const c of s.camps) c.next = 1e9; this.opt = { inf: true, move: false, shoot: false, cds: true }; s.canShop = () => true; const c = o.at || { x: -206, z: 0 }; const g = {};
    s.gain(this.me, 0, '', 26000); this.me.gold = 60000; Object.assign(this.me, { x: c.x, z: c.z }); s.map.col.ground(c.x, c.z, 12, .6, .3, g); this.me.y = g.h; this.me.yaw = -Math.PI / 2; for (const b of this.me.abilities) while (this.me.points && s.canRank(this.me, b.idx) && b.rank < (b.idx === 3 ? 2 : 3)) s.rankUp(this.me, b.idx);
    this.dum = s.agents.filter(a => a !== this.me); this.dum.forEach((a, i) => { a.dummy = { x: c.x + 9 + i * 5.5, z: c.z + (i % 2 ? 5 : -5) * (.4 + i * .18), i }; s.gain(a, 0, '', 14000); this.place(a); });
  }
  place(a) { const g = {}, D = a.dummy, s = this.sim; s.map.col.ground(D.x, D.z, 14, .6, .3, g); const n = s.nav.find(D.x, g.h, D.z, 6); const q = n >= 0 ? s.nav.last(n, { x: D.x, z: D.z }) : { x: D.x, z: D.z, y: g.h }; Object.assign(a, { x: q.x, y: q.y ?? g.h, z: q.z, vx: 0, vz: 0, vy: 0, yaw: Math.PI / 2 }); D.x = a.x; D.z = a.z; }
  trainStep() { const s = this.sim, me = this.me, O = this.opt; if (O.inf) { me.stam = me.stats.stamina; if (me.ammo <= 0) me.ammo = s.magOf(me); } if (O.cds) for (const b of me.abilities) if (b.cd > 1.2) b.cd = 1.2; for (const a of this.dum) { if (!a.alive) { a.respawnT = Math.min(a.respawnT, 2); continue; } const D = a.dummy; if (dist2(a.x, a.z, D.x, D.z) > 14 || Math.abs(a.y - me.y) > 40) this.place(a); if (s.time - a.lastHurt > 4 && a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * .02); const i = a.input; i.mx = i.mz = 0; i.fire = false; i.crouch = false; if (O.move) { const w = Math.sin(s.time * (.9 + D.i * .17) + D.i * 2); i.mz = Math.sign(w); if (Math.random() < .004) i.dash = true; if (Math.random() < .004) i.jump = true; } else { const dx = D.x - a.x, dz = D.z - a.z, d = Math.hypot(dx, dz); if (d > .8) { i.mx = dx / d; i.mz = dz / d; } } const d = dist2(a.x, a.z, me.x, me.z); if (d > .5) a.yaw = yawTo(me.x - a.x, me.z - a.z); a.pitch = 0; if (O.shoot && d < 40 && me.alive && a.ammo > 0 && Math.sin(s.time * 1.3 + D.i) > .3) { i.fire = true; a.yaw += Math.sin(s.time * 2 + D.i) * .05; } if (a.ammo <= 0) i.reload = true; } }
  voices() { const ids = new Map(this.sim.agents.map(a => [a.def.id, a])); if (this.mode === 'match') this.sim.after(1.2, () => this.sim.ev('voice', this.me, { k: 'select' })); if (this.mode !== 'train') for (const d of DUOS) { const a = ids.get(d.a), b = ids.get(d.b); if (a && b) d.lines.forEach(([w, tx], i) => this.sim.after(5 + i * 3.6, () => this.sim.ev('voice', w === d.a ? a : b, { text: tx }))); } }
  act(k, dn) {
    const h = this.hud, P = this.player; if (h && h.key(k, dn)) return; if (this.ui || this.paused) return; if (this.mode === 'watch') return; if (k === 'bless' && dn) { if (!this.sim.useRevive(this.team) && h) h.toast('A Bênção da Serpente não está disponível'); return; } if (k.startsWith('ab') && dn) this.lastHold = +k[2] - 1; P.action(k, dn);
  }
  rankUp(i) { if (this.sim.rankUp(this.me, i)) { this.audio && this.audio.ui('rank'); return true; } return false; }
  order(k, o = {}) { const m = this.sim.teams[this.team].mind; if (!m) return; m.order({ k, by: this.me, x: this.me.x, y: this.me.y, z: this.me.z, ...o }); }
  ping(kind) { const p = this.player.trace(), u = this.player.tgt, sim = this.sim; let k = kind || 'attack', lane = sim.map.zoneAt(p.x, p.z).lane, name = sim.map.zoneAt(p.x, p.z).name; if (!kind) { if (u && u.team !== this.team && u.kind === 'agent') k = 'attack'; else if (u && u.kind === 'structure') k = u.team === this.team ? 'defend' : 'objective'; else k = 'group'; } this.order(k, { x: p.x, y: p.y, z: p.z, lane, u }); return { x: p.x, y: p.y, z: p.z, k, name, u }; }
  frame(rdt) {
    const sim = this.sim, eng = this.eng; let dt = rdt; if (this.paused) { eng.view.update(0, 1, eng.cam, this.me); if (this.hud) this.hud.frame(rdt); if (this.audio) this.audio.frame(rdt); this.player.look(rdt); this.player.camera(rdt, 1); return; }
    this.player.look(rdt); this.acc += dt * this.speed * this.slow; let n = 0; const max = this.speed > 1 ? 14 : 5; while (this.acc >= DT && n < max) { eng.view.snap(); this.player.apply(); if (this.mode === 'train') this.trainStep(); sim.tick(DT); this.drain(); this.acc -= DT; n++; } if (this.acc > DT * 2) this.acc = 0; const al = clamp01(this.acc / DT);
    eng.minute = Math.min(43, sim.time / 60); eng.eclipse = sim.mapEvents.cur && sim.mapEvents.cur.k === 'eclipse' ? 1 : 0; const P = this.player; P.camera(rdt, al); eng.cam.updateMatrixWorld(); eng.view.update(dt, al, eng.cam, this.mode === 'watch' ? null : this.me); eng.view.shields && eng.view.shields(dt); const Ps = eng.post; Ps.hurt = Math.max(0, Ps.hurt - rdt * 1.6, this.me.alive && this.mode !== 'watch' ? clamp01((.3 - this.me.hp / this.me.maxHp) * 1.4) * .5 : 0); Ps.heal = Math.max(0, Ps.heal - rdt * 1.8); Ps.blur = this.store.settings.motion ? Math.max(P.dk > .3 ? P.dk * .5 : 0, 0) : 0; Ps.sat = this.me.alive || this.mode === 'watch' ? Math.min(1, Ps.sat + rdt * 2) : Math.max(.25, Ps.sat - rdt * 1.5);
    if (this.hud) this.hud.frame(rdt); if (this.audio) this.audio.frame(rdt); this.histT -= dt; if (this.histT <= 0 && !sim.over) { this.histT = 20; this.hist.push([Math.round(sim.time), Math.round(sim.teams[0].gold), Math.round(sim.teams[1].gold), sim.teams[0].kills, sim.teams[1].kills, Math.round(this.me.totalGold), Math.round(this.me.rec.dmg)]); }
    if (this.store.settings.autoLevel && this.me.points && this.mode === 'match' && !P.auto) this.autoLevel(); if (this.store.settings.autoShop && this.mode === 'match' && !P.auto && !sim.over && (this.buyT -= dt) < 0) { this.buyT = .5; if (this.ui !== 'shop' && sim.canShop(this.me)) this.autoShop(); }
    if (sim.over && !this.done) { this.endT += rdt; this.slow = this.endT < 2.5 ? .4 : 1; if (this.endT > 6.5) { this.done = true; this.o.onEnd && this.o.onEnd(this.summary()); } }
  }
  drain() { const E = this.sim.events; if (!E.length) return; const L = E.splice(0, E.length); for (const e of L) { this.eng.view.handle(e); if (e.t === 'hit') this.onHit(e); if (this.audio) this.audio.on(e); if (this.hud) this.hud.on(e); } }
  onHit(e) { if (e.u === this.me && !e.d.dot) { this.player.hurt(e.d.src, e.d.v || 0); this.eng.post.hurt = Math.min(1, this.eng.post.hurt + (e.d.v || 0) / this.me.maxHp * 2.4); } }
  autoLevel() { const a = this.me, O = [3, 0, 2, 1]; for (const i of O) if (this.sim.canRank(a, i) && (i === 3 || a.abilities[i].rank <= Math.min(...[0, 1, 2].map(j => a.abilities[j].rank)) + 1)) { this.sim.rankUp(a, i); return; } for (const i of [0, 1, 2]) if (this.sim.canRank(a, i)) { this.sim.rankUp(a, i); return; } }
  // Sugestão de compra: mesma lógica usada pelos bots
  suggest() { try { const id = chooseNext({ a: this.me, sim: this.sim, p: { aggr: .5, map: .5, farm: .5, patience: .5 }, rng: this.sugR ||= new RNG(this.seed ^ 77), itemNoise: this.sugN ||= {}, diff: { tactics: .8, shop: 1 }, mind: this.sim.teams[this.team].mind }); return typeof id === 'string' ? id : id && id.id; } catch { return null; } }
  // Build em uso, fila do que a pessoa quer antes e próxima compra
  build() { return current(this.store.profile, this.me.def.id); }
  enqueue(id) { const i = this.queue.indexOf(id); if (i >= 0) this.queue.splice(i, 1); else this.queue.push(id); }
  next() {
    const me = this.me; this.queue = this.queue.filter(id => !has(id, me.items)); const n = nextBuy([...this.queue, ...this.build().items], me.items, me.gold); if (n) return n;
    /* Build completa: segue a sugestão para esta partida */
    const t = this.sim.time; if (!this.extra || t - this.extraT > 12 || has(this.extra, me.items)) { this.extra = this.suggest(); this.extraT = t; } const it = ITEM[this.extra]; if (!it || canEquip(it, me.items)) return null; const cost = itemCost(it, me.items); return { id: it.id, goal: it.id, cost, ok: me.gold >= cost, extra: true };
  }
  // Resumo para a tela: o que entra na próxima visita à loja e o que vem depois
  plan() {
    const me = this.me, x = this.next(), P = plan([...this.queue, ...this.build().items], me.items, me.gold); if (P.now.length || P.next || !x) return P;
    return x.ok ? { now: [x], next: null, later: [], extra: true } : { now: [], next: { id: x.goal, cost: x.cost, have: me.gold }, later: [], extra: true };
  }
  // Compra automática: uma por vez, sempre na loja da base, em um comerciante ou à espera do renascimento
  autoShop() { const n = this.next(); if (!n || !n.ok || this.sim.buy(this.me, n.id)) return; if (this.hud) this.hud.bought(n); }
  summary() {
    const s = this.sim, me = this.me, win = s.winner === this.team, pick = a => { const r = a.rec, tk = Math.max(1, s.teams[a.team].kills); return { agent: a.def.id, name: a.name, human: a === me, team: a.team, k: r.kills, d: r.deaths, a: r.assists, dmg: Math.round(r.dmg), taken: Math.round(r.taken), heal: Math.round(r.heal), self: Math.round(r.selfHeal), str: Math.round(r.structDmg), strK: r.structKills, obj: r.objectives, gold: Math.round(a.totalGold), lvl: a.level, acc: r.shots ? Math.min(1, r.hits / r.shots) : 0, head: r.hits ? r.heads / r.hits : 0, part: (r.kills + r.assists) / tk, casts: r.casts, castHits: r.castHits, items: a.items.slice(), wanted: Math.round(r.wanted), troops: r.troops, camps: r.camps, chests: r.chests, streak: r.bestStreak, solo: r.soloDeaths, ints: r.interrupts, revives: r.revives, absorbed: Math.round(r.absorbed || 0), deaths: a === me ? r.deathLog.slice(-20) : undefined, goldLog: undefined }; };
    const all = s.agents.map(pick), mine = all.find(q => q.human) || all[0]; const T = all.filter(q => q.team === this.team), avg = k => T.reduce((v, q) => v + q[k], 0) / T.length || 1; const perf = clamp((mine.k + mine.a * .5) / Math.max(1, avg('k') + avg('a') * .5) * .25 + mine.dmg / avg('dmg') * .18 + (mine.heal / Math.max(400, avg('heal'))) * .08 + (mine.str + mine.obj * 700) / Math.max(1, avg('str') + avg('obj') * 700) * .17 + (1 - clamp(mine.d / Math.max(4, avg('d') * 1.6), 0, 1)) * .22, 0, 1);
    return { win, me: mine, all, team: this.team, time: Math.round(s.time), kills: [s.teams[0].kills, s.teams[1].kills], perf, level: this.o.levelN ?? 1, diff: this.o.level, ranked: this.mode === 'match' && !this.o.autoplay, hist: this.hist, seed: this.seed, log: s.log.filter(l => ['structure', 'boss_dead', 'train_captured', 'end'].includes(l.type)).map(l => ({ t: Math.round(l.time), k: l.type, team: l.team, name: l.name || '', lane: l.lane || '' })) };
  }
  dispose() { this.live = false; const I = this.input; I.enabled = false; I.onAct = I.onFire = I.onAim = null; I.unlock(); if (this.hud) this.hud.detach(); if (this.audio) this.audio.detach(); this.sim.map.col.dyn.length = 0; const P = this.eng.post; P.hurt = P.heal = P.blur = 0; P.sat = 1; }
}
export { AGENT };
