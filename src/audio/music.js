// Trilha adaptativa. O lobby tem a própria valsa; a escolha confirmada traz tensão; a partida abre com uma pancada
// e cavalga por cinco temas (amanhecer → Eclipse), com camadas que entram conforme o combate.
import { INS } from './instruments.js';
import { THEMES, phase } from './score.js';
import { clamp01 } from '../core/math.js';
const PAN = { gtr: -.38, banjo: .36, acc: .16, piano: -.12, cel: .4, stac: .26, twang: -.14, whis: .12, harm: -.1, fid: .24, trp: .2, horn: -.22, chor: 0, strs: 0, pgtr: -.3, chug: .3 };
// Acordes abertos no estéreo, uma voz em cada lugar
const WIDE = { strs: .75, chor: .65, horn: .5, acc: .45, trp: .5 };
const ECHO = { twang: .3, whis: .34, harm: .2, trp: .12, cel: .3 };
// Volume de cada timbre quando está com a melodia
const LEAD = { piano: .5, acc: .34, whis: .3, harm: .38, twang: .52, trp: .34, horn: .42, fid: .34, banjo: .5, gtr: .62, chor: .5, strs: .42 };
// Oitava em que cada timbre canta melhor
const REG = { horn: -12, twang: -12, chor: -12, gtr: 0, trp: 0, strs: 0, whis: 12, piano: 0 };
const has = (L, st) => L.includes(st);

export class Music {
  constructor(c, out, au) {
    this.c = c; this.au = au; this.out = c.createGain(); this.lpf = c.createBiquadFilter(); this.lpf.type = 'lowpass'; this.lpf.frequency.value = 18000; this.lpf.Q.value = .3; this.out.connect(this.lpf); this.lpf.connect(out);
    this.rv = c.createGain(); this.rv.gain.value = .34; this.rv.connect(au.rev); this.dl = c.createDelay(1); this.dl.delayTime.value = .34; const fb = c.createGain(); fb.gain.value = .34; const df = c.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 2600; this.dl.connect(df); df.connect(fb); fb.connect(this.dl); df.connect(this.out);
    this.tr = null; this.want = null; this.I = 0; this.tI = 0; this.inn = 0; this.tm = c.startRendering ? 0 : setInterval(() => this.run(), 50);
  }
  // Uma pista por tema: ao trocar, a antiga some e a nova já entra inteira
  open(id) {
    const c = this.c, T = THEMES[id], g = c.createGain(); g.gain.value = T.gain || 1; g.connect(this.out); const B = v => { const q = c.createGain(); q.gain.value = v; q.connect(g); return q; }; const mel = B(T.lead || 1), h = B(1), dr = B(1), bs = B(1); mel.connect(this.rv); h.connect(this.rv); const dv = c.createGain(); dv.gain.value = .3; dr.connect(dv); dv.connect(this.rv);
    this.tr = { id, T, g, mel, har: h, dr, bs, pan: new Map(), step: 0, bar: 0, fi: 0, dur: 60 / T.bpm / 4, cyc: 0 }; this.dl.delayTime.setTargetAtTime(this.tr.dur * 3, c.currentTime, .05); return this.tr;
  }
  close(s = .5) { const q = this.tr; if (!q) return; this.tr = null; const t = this.c.currentTime; q.g.gain.setTargetAtTime(0, t, s / 3); setTimeout(() => q.g.disconnect(), s * 1000 + 1500); }
  menu(on) { this.want = on ? 'lobby' : null; this.I = this.tI = 0; if (on && this.fin) { const q = this.fin; this.fin = null; q.g.gain.setTargetAtTime(0, this.c.currentTime, .5); this.wait = this.c.currentTime + .9; setTimeout(() => q.g.disconnect(), 4000); } if (!this.tr || this.tr.id !== this.want) this.close(on ? 1.2 : .5); }
  // Escolha confirmada e carregamento
  draft() { this.want = 'draft'; this.close(.35); this.wait = this.c.currentTime + .15; }
  // Início de partida: rufar, chicote, pancada e o tema entra no tempo forte
  begin() {
    this.close(.25); const t = this.c.currentTime + .12, q = this.open('dawn'), D = .95; this.drum('roll', t, .5); for (let i = 0; i < 11; i++) this.drum('taiko', t + D * (1 - ((11 - i) / 11) ** 1.35), .12 + i * .035, 1.15); this.drum('whip', t + D - .22, .5);
    const s = t + D; this.drum('crash', s, .5); this.drum('taiko', s, .8); this.drum('kick', s, .7); for (const m of [38, 45, 50, 53]) this.note('horn', s, m, .34, 1.5, 'har'); for (const m of [50, 57, 62]) this.note('chor', s, m, .3, 1.7, 'har'); this.note('pgtr', s, 38, .34, 1.7, 'har'); this.note('bell', s, 62, .3, 0, 'har');
    this.want = 'dawn'; this.t = s + q.dur * 16; this.hot = this.t + 26;
  }
  state(mn, combat, sim, team, inside) {
    if (sim.over) return; const now = this.c.currentTime, dt = Math.min(.1, now - (this.st || now)); this.st = now; if (!this.tr || this.tr.id === 'lobby' || this.tr.id === 'draft') { if (sim.time < 12) this.begin(); } this.want = phase(mn);
    const c = sim.teams[team]; const near = c && c.core && c.core.hp < c.core.maxHp * .999 ? .35 : 0; this.tI = clamp01(combat + near); this.I += (this.tI - this.I) * (1 - Math.exp(-dt * (this.tI > this.I ? 2.6 : .35)));
    if (inside !== this.inn) { this.inn = inside; this.lpf.frequency.setTargetAtTime(inside ? 480 : 18000, now, .12); }
  }
  // Fim de partida: fanfarra em Ré maior ou o mesmo tema se apagando em menor
  sting(win) {
    this.want = null; this.close(.4); const t = this.c.currentTime + .3, q = this.open('dawn'); this.tr = null; this.fin = q; const N = (k, a, m, g, l, b = 'mel') => this.note(k, a, m, g, l, b, q), D = (k, a, g, r) => this.drum(k, a, g, r, q);
    if (win) { const u = .17; D('crash', t, .5); [[0, 62, 3], [3, 57, 1], [4, 62, 2], [6, 64, 2], [8, 66, 3], [11, 64, 1], [12, 69, 8]].forEach(([p, m, l]) => { N('trp', t + p * u, m, .4, l * u); N('horn', t + p * u, m - 12, .4, l * u); N('strs', t + p * u, m, .26, l * u, 'har'); }); [0, 4, 6, 8, 11, 12].forEach(p => D('taiko', t + p * u, .5)); D('roll', t + u * 12 - 1.32, .4); const e = t + 12 * u; D('crash', e, .6); D('kick', e, .8); [38, 50, 57, 62, 66].forEach(m => { N('horn', e, m, .3, 3, 'har'); N('chor', e, m, .3, 3.4, 'har'); }); N('pgtr', e, 38, .3, 2.6, 'har'); [74, 78, 81, 86].forEach((m, i) => N('cel', e + i * .09, m, .3, 0)); N('bell', e, 62, .3, 0); }
    else { const u = .3; [[0, 62, 3], [3, 57, 1], [4, 62, 2], [6, 60, 2], [8, 58, 4], [12, 57, 10]].forEach(([p, m, l]) => { N('twang', t + p * u, m - 12, .5, l * u); N('chor', t + p * u, m - 12, .22, l * u, 'har'); }); for (const [p, m] of [[0, 38], [4, 36], [8, 34], [12, 33]]) { N('strs', t + p * u, m + 12, .3, 1.3, 'har'); N('strs', t + p * u, m + 19, .2, 1.3, 'har'); D('taiko', t + p * u, .5, .85); } N('bell', t + 12 * u, 45, .4, 0); }
  }
  // ---------- Toque ----------
  note(k, t, m, g, len, bus = 'har', q = this.tr, pan = PAN[k] || 0) {
    const c = this.c, f = 440 * 2 ** ((m - 69) / 12), Z = INS[k]; let b = 0; for (let i = 1; i < Z.length; i++) if (Math.abs(Math.log2(f / Z[i][0])) < Math.abs(Math.log2(f / Z[b][0]))) b = i; const B = this.au.buf.get('#' + k + b); if (!B || !B.duration) return; const s = c.createBufferSource(); s.buffer = B; s.playbackRate.value = f / Z[b][0]; const G = c.createGain(); t = Math.max(t, c.currentTime); G.gain.setValueAtTime(g, t); s.start(t); if (len) { G.gain.setTargetAtTime(0, t + len, .06); s.stop(t + len + .5); } s.connect(G);
    const key = bus + k + pan; let P = q.pan.get(key); if (!P) { P = c.createStereoPanner(); P.pan.value = pan; P.connect(q[bus]); if (ECHO[k] && bus === 'mel') { const e = c.createGain(); e.gain.value = ECHO[k]; P.connect(e); e.connect(this.dl); } q.pan.set(key, P); } G.connect(P);
  }
  drum(k, t, g, r = 1, q = this.tr) { const B = this.au.buf.get('#d' + k); if (!B || !B.duration || g < .008) return; const c = this.c, s = c.createBufferSource(); s.buffer = B; s.playbackRate.value = r * (1 + (Math.random() - .5) * .02); const G = c.createGain(); G.gain.value = g * (.92 + Math.random() * .16); s.connect(G); G.connect(q.dr); s.start(Math.max(t, c.currentTime)); }
  run() { const c = this.c; if (c.state !== 'running') return; this.sched(c.currentTime, .24); }
  sched(now, ahead) {
    if (!this.want && !this.tr) return; if (!this.tr) { if (now < (this.wait || 0)) return; this.open(this.want); this.t = now + .1; } if (this.t < now - .4) this.t = now + .05;
    while (this.tr && this.t < now + ahead) { this.tick(this.t); this.t += this.tr.dur; }
  }
  tick(t) {
    const q = this.tr, T = q.T, st = q.step, F = T.form[q.fi % T.form.length], S = T.S[F[0]], o = F[1], last = q.bar === S.ch.length - 1;
    const base = T.style === 'waltz' || T.style === 'clock' ? 0 : t < (this.hot || 0) ? .6 : o.hot ? .3 : o.lead ? .18 : .1; const x = { t, st, bar: q.bar, last, o, S, T, u: q.dur, I: Math.max(base, this.I), ch: S.ch[q.bar], nx: S.ch[(q.bar + 1) % S.ch.length], first: q.bar === 0 && st === 0, n: q.fi }; STYLE[T.style](this, x); this.melody(x);
    if (++q.step >= T.bar) { q.step = 0; if (++q.bar >= S.ch.length) { q.bar = 0; q.fi++; if (this.want && this.want !== q.id && this.want !== 'lobby') this.swap(t + q.dur); } else if (q.bar % 4 === 0 && this.want && this.want !== q.id && THEMES[q.id].style !== 'waltz') this.swap(t + q.dur); }
  }
  // Troca de fase no tempo forte, com sino e prato
  swap(t) { this.close(1.4); this.open(this.want); this.drum('crash', t, .42); this.drum('taiko', t, .6); this.note('bell', t, 50, .34, 0, 'har'); }
  // Fundamental em uma oitava escolhida e vozes do acorde acima de um limite
  root(p, lo) { return lo + ((p - lo) % 12 + 12) % 12; }
  tones(ch, lo, n = 3) { const L = ch.n.map(p => this.root(p, lo)).sort((a, b) => a - b), o = []; for (let i = 0; o.length < n; i++) o.push(L[i % L.length] + 12 * Math.floor(i / L.length)); return o; }
  chord(k, t, L, g, len, bus = 'har', sp = 0) { const n = L.length - 1, w = WIDE[k]; L.forEach((m, i) => this.note(k, t + i * sp, m, g, len, bus, this.tr, w && n ? (i / n * 2 - 1) * w : PAN[k] || 0)); }
  melody(x) {
    const { S, o, st, u, t, I, ch } = x; if (!o.lead || !S.mel.length) return; const p = x.bar * x.T.bar + st, war = x.T.style !== 'waltz' && I > .55; for (const [q, m, l] of S.mel) if (q === p) {
      const len = l * u * .94, ac = st === 0 ? 1.08 : st % 4 === 0 ? 1 : .9, sing = (k, g, d = 0) => { const r = REG[k] ?? 0; this.note(k, t + (Math.random() - .5) * .006, m + r + d, (LEAD[k] || .35) * g * ac * (1 + (x.T.style === 'waltz' ? 0 : I * .22)), len + (k === 'twang' || k === 'piano' || k === 'gtr' ? .25 : 0), 'mel'); };
      sing(o.lead, 1, o.up ? 12 : 0); if (o.lead === 'piano') sing('piano', .42, 12); if (o.lead === 'gtr') sing('gtr', .7, 12); if (o.two) sing(o.two, .6); if (o.third) { const c = ch.n.map(n => { let v = this.root(n, m - 12); while (v > m - 3) v -= 12; return v; }).filter(v => v < m - 2).sort((a, b) => b - a)[0]; if (c) this.note('trp', t, c, .22 * ac, len, 'mel'); } if (war && o.lead !== 'horn' && o.two !== 'horn') sing('horn', .55 * clamp01((I - .55) * 3)); if (war && x.T.style === 'epic') sing('chor', .5);
    }
  }
}
// ---------- Arranjos: o que cada estilo toca em um passo (semicolcheia) ----------
const STYLE = {
  // Valsa de saloon: baixo no um, acorde no dois e no três, vassourinhas
  waltz(M, x) {
    const { t, st, bar, ch, o, u } = x, L = M.tones(ch, 52), hum = () => (Math.random() - .5) * .012; if (st === 0) { M.note('bass', t, M.root(bar % 2 ? ch.n[2] : ch.b, 33), .42, u * 9, 'bs'); if (!o.gtr) M.note('piano', t + hum(), M.root(ch.b, 40), .22, u * 5); if (!o.thin || o.gtr) M.chord('strs', t, M.tones(ch, 55), .05, u * 11.5); }
    if (st === 4 || st === 8) { if (!o.gtr) M.chord('piano', t + hum(), L, .13, u * 3); else M.note('gtr', t, L[0], .14, 0); if (!o.thin) M.drum('brush', t, st === 4 ? .16 : .12); } if (st === 0 && !o.thin) M.drum('brush', t, .06, .8); if (o.gtr && st % 2 === 0) { const A = M.tones(ch, 50, 5); M.note('gtr', t + hum(), A[[0, 2, 3, 4, 3, 2][st >> 1]], st === 0 ? .3 : .22, 1.4); }
    if (o.lead !== 'acc' && !o.thin && (st === 4 || st === 8)) M.chord('acc', t, M.tones(ch, 60), .05, u * 2.4); if (!o.lead && st === 0 && bar % 2 === 0) M.note('cel', t, M.root(ch.n[2], 76), .16, 0, 'mel'); if (x.last && st === 6 && !o.thin) for (let i = 0; i < 3; i++) M.note('piano', t + i * u * 2, M.root(ch.n[i], 67 + i * 4), .16, u * 2, 'mel');
  },
  // Contagem: relógio, coração e cordas em trêmulo que sobem
  clock(M, x) {
    const { t, st, bar, ch, u } = x, up = .55 + bar * .06; if (st % 4 === 0) M.drum('tick', t, st % 8 ? .16 : .26, st % 8 ? .84 : 1); if (st === 0 || st === 3) M.drum('kick', t, st ? .34 : .5); if (st === 0) { M.note('strs', t, 38, .26 * up, u * 15.6); M.chord('strs', t, M.tones(ch, 57, 2), .13 * up, u * 15.6); M.note('ebass', t, 38, .34, u * 9, 'bs'); if (bar % 4 === 0) { M.drum('taiko', t, .6); M.note('bell', t, 50, .26, 0); } }
    if (st % 2 === 0) M.note('stac', t, M.tones(ch, 50)[[0, 0, 1, 0, 2, 0, 1, 0][st >> 1]], (.1 + bar * .018) * (st % 4 ? .8 : 1), u * 1.6); if (bar % 2 && has([4, 7, 10, 12, 14], st)) M.drum('tom', t, .16 + bar * .02, 1.1 - st * .02); if (x.last && st === 4) M.drum('roll', t, .34);
  },
  // Cavalgada: baixo a galope, cascos, violão no contratempo
  gallop(M, x) {
    const { t, st, bar, ch, o, u, I, last } = x, g = st % 4, R = M.root(ch.b, 33), low = o.lead ? 1 : .8; if (g !== 1) { const f = has([12, 14, 15], st) && bar % 2 ? M.root(ch.n[2], 33) : R; if (g === 0 || I > .16) M.note(I > .5 ? 'ebass' : 'bass', t, f, (g === 0 ? .46 : .3) * low, u * (g === 0 ? 1.7 : .85), 'bs'); M.drum('clop', t, (g === 0 ? .13 : .08) * (1 - I * .5), g === 0 ? .92 : 1.05); }
    if (st === 0 || st === 8) M.drum('kick', t, .4 + I * .3); if (st === 10 && I > .3) M.drum('kick', t, .3 + I * .2); if (st === 4 || st === 12) { M.drum('snare', t, .14 + I * .26); if (I < .5) M.drum('rim', t, .16); } if (has([7, 15], st) && I > .25) M.drum('snare', t, .05 + I * .06); if (g === 2) M.drum('tamb', t, .09 + I * .08); if (I > .45) M.drum('hat', t, (g === 0 ? .1 : g === 2 ? .13 : .06) * I);
    if (g === 2 || st === 4 || st === 12) M.chord('gtr', t, M.tones(ch, 52, 4), st % 8 === 4 ? .15 : .1, u * 1.5, 'har', .007); if (st === 0) { M.chord('strs', t, M.tones(ch, 57), .07 + I * .07, u * 15.7); if (I > .62) M.note('pgtr', t, M.root(ch.r, 38), .13 * I, u * 14); }
    if (I > .38 && st % 2 === 0) { const A = M.tones(ch, 50, 4); M.note('stac', t, A[[0, 2, 1, 2, 3, 2, 1, 2][st >> 1]], .2 * clamp01((I - .3) * 2) * (g ? .8 : 1), u * 1.5); } if (I > .6 && g !== 1) M.note('chug', t, M.root(ch.r, 38), .2 * I * (g ? .7 : 1), 0); if (I > .5 && has([0, 3], st) && bar % 4 === 3) M.chord('horn', t, M.tones(ch, 50), .16, u * 1.8); if (I > .5 && st === 0 && bar % 2 === 0) M.drum('taiko', t, .5 * I);
    if (last || (bar % 4 === 3 && I > .5)) { if (st >= 8) M.drum('tom', t, (.14 + st * .016) * (.6 + I * .5), 1.5 - st * .055); if (last && st === 15) M.drum('whip', t - .02, .1 + I * .12); } if (x.first && x.n) M.drum('crash', t, .14 + I * .22);
  },
  // Trem: caixa em semicolcheias, baixo que alterna, banjo em rolo
  train(M, x) {
    const { t, st, bar, ch, o, u, I, last } = x, g = st % 4; if (g === 0) { M.drum('kick', t, .3 + I * .3 + (st % 8 ? 0 : .06)); const w = st === 12 && bar % 2; M.note(I > .55 ? 'ebass' : 'bass', t, w ? M.root(x.nx.b, 33) + (M.root(x.nx.b, 33) > M.root(ch.b, 33) ? -2 : 2) : st % 8 ? M.root(ch.n[2], 33) : M.root(ch.b, 33), .42, u * 3, 'bs'); } M.drum('brush', t, (g === 2 ? .2 : .07) * (.8 + I * .4)); if (g === 2) M.drum('snare', t, .1 + I * .24); if (I > .35 && (g === 3 || st % 8 === 1)) M.drum('snare', t, .07 * I); if (g % 2 === 0) M.drum('shk', t, .08 + I * .05);
    const B = M.tones(ch, 62, 5), P = [0, 2, 4, 1, 3, 4, 0, 2, 4, 1, 3, 4, 2, 1, 3, 2]; if (o.lead !== 'banjo' && (I < .8 || g % 2 === 0)) M.note('banjo', t, B[P[st]], (g === 0 ? .2 : .14) * (o.lead ? .85 : 1.25), u * 2.4); if (g === 2) M.chord('gtr', t, M.tones(ch, 52, 4), .12, u * 1.2, 'har', .006); if (st === 0) M.chord('strs', t, M.tones(ch, 57), .06 + I * .08, u * 15.6);
    if (!o.lead && bar % 2 === 0 && has([0, 3, 6, 8], st)) M.note('twang', t, M.root(st === 6 ? ch.n[1] : st === 3 ? ch.n[2] : ch.r, 40), .34, u * 2.6, 'mel'); if (I > .4 && g !== 1) M.note('stac', t, M.tones(ch, 52, 4)[[0, , 1, 2, 3, , 2, 1, 0, , 1, 2, 3, , 2, 3][st] || 0], .16 * I, u * 1.2); if (I > .6 && g % 2 === 0) M.note('chug', t, M.root(ch.r, 38), .2 * I, 0); if (I > .62 && st === 0) M.note('pgtr', t, M.root(ch.r, 38), .12 * I, u * 14); if (I > .5 && has([0, 6, 12], st) && bar % 4 === 3) M.chord('horn', t, M.tones(ch, 52), .15, u * 1.6); if (I > .5 && (st === 0 || st === 6)) M.drum('taiko', t, .4 * I);
    if (bar % 4 === 0 && st === 0) { M.chord('acc', t, M.tones(ch, 64), .045, u * 3); M.chord('acc', t + u * 4, M.tones(ch, 64), .045, u * 7); } if (last && st >= 8) M.drum('snare', t, .08 + (st - 8) * .03); if (x.first && x.n) M.drum('crash', t, .12 + I * .2); if (o.lead && last && st === 12) M.drum('anvil', t, .08 + I * .06);
  },
  // Rumba flamenca: rasgueado, cajón, palmas e castanholas
  rumba(M, x) {
    const { t, st, bar, ch, o, u, I, last } = x, g = st % 4, A = M.tones(ch, 50, 5), k = o.lo ? .7 : 1; const G = { 0: .22, 3: .13, 6: .2, 8: .1, 10: .13, 12: .2, 14: .12 }[st]; if (G) M.chord('gtr', t, st === 3 || st === 10 ? [...A].reverse().slice(0, 4) : A, G * .82 * k, u * (st === 0 ? 2.6 : 1.4), 'har', .009); if (has([0, 6, 12], st)) M.note(I > .55 ? 'ebass' : 'bass', t, st === 12 ? M.root(x.nx.b, 33) : st === 6 ? M.root(ch.n[2], 33) : M.root(ch.b, 33), .46, u * 4, 'bs');
    if (st === 0 || st === 7 || st === 10) M.drum('kick', t, (st ? .24 : .4) + I * .22); if (st === 4 || st === 12) { M.drum('snare', t, .1 + I * .26); M.drum('rim', t, .12); } if (has([2, 6, 11, 14], st)) M.drum('clap', t, (.09 + I * .07) * k); if (has(bar % 2 ? [0, 3, 6, 8, 9, 10, 12, 14] : [0, 3, 6, 7, 8, 12], st)) M.drum('cast', t, .13 + I * .05); if (g === 2) M.drum('shk', t, .07); if (I > .5) M.drum('hat', t, (g ? .06 : .1) * I);
    if (st === 0) M.chord('strs', t, M.tones(ch, 57), .06 + I * .08, u * 15.6); if (!o.lead && !o.lo && bar % 4 >= 2 && st % 2 === 0) M.note('gtr', t, M.tones(ch, 69, 4)[[3, 2, 1, 2, 1, 0, 1, 0][st >> 1]], .3, .8, 'mel'); if (I > .4 && has([0, 3, 6, 8, 11, 14], st)) M.note('stac', t, M.tones(ch, 50, 4)[[0, 1, 2, 3, 2, 1][[0, 3, 6, 8, 11, 14].indexOf(st)]], .22 * I, u * 1.5); if (I > .6 && has([0, 3, 6, 8, 10, 12, 14], st)) M.note('chug', t, M.root(ch.r, 38), .2 * I, 0); if (I > .62 && st === 0) M.note('pgtr', t, M.root(ch.r, 38), .12 * I, u * 14); if (I > .45 && has([0, 6, 10], st)) M.drum('taiko', t, (st ? .28 : .5) * I); if (I > .55 && bar % 4 === 3 && has([8, 11, 14], st)) M.chord('trp', t, M.tones(ch, 62), .12, u * 1.6);
    if (last && st >= 10) M.drum('tom', t, .12 + I * .2, 1.6 - st * .06); if (x.first && x.n) M.drum('crash', t, .13 + I * .22);
  },
  // Lua: meio-tempo pesado, celesta, coro e tambores fundos
  moon(M, x) {
    const { t, st, bar, ch, o, u, I, last } = x, g = st % 4; if (st === 0 || st === 10) M.drum('taiko', t, (st ? .36 : .6) + I * .15); if (st === 8) M.drum('big', t, .16 + I * .3); if (has([0, 3, 10], st)) M.drum('kick', t, .24 + I * .35); if (I > .25 && g === 2) M.drum('tamb', t, .1 * I + .03); if (I > .35) M.drum('hat', t, (g === 0 ? .12 : g === 2 ? .1 : .06) * I); if (st % 2 === 0) M.drum('shk', t, g ? .05 : .08);
    if (st === 0) { M.note('bass', t, M.root(ch.b, 33), .5, u * 7, 'bs'); M.chord('strs', t, M.tones(ch, 53), .11 + I * .05, u * 15.8); if (bar % 2 === 0 || I > .4) M.chord('chor', t, M.tones(ch, 55), .075 + I * .07, u * 15.8); if (bar % 4 === 0) M.note('bell', t, M.root(ch.r, 48), .3, 0); } if (g % 2 === 0 && I > .22) M.note('ebass', t, M.root(ch.b, 33), .26 * (st === 0 ? 1.2 : .85), u * 1.3, 'bs');
    const A = M.tones(ch, 72, 4); if (st % 2 === 0) M.note('cel', t, A[[0, 2, 1, 3, 2, 1, 2, 0][st >> 1]], (o.lead ? .13 : .2) * (st ? 1 : 1.2), 0, 'mel'); if (I > .32 && g !== 1) M.note('stac', t, M.tones(ch, 48, 4)[[0, , 0, 1, 0, , 2, 1, 0, , 0, 1, 3, , 2, 1][st] || 0], .26 * clamp01(I * 1.2) * (g ? .8 : 1), u * 1.3); if (I > .6 && has([0, 3, 6, 10, 11, 14], st)) M.note('chug', t, M.root(ch.r, 36), .24 * I, 0); if (I > .6 && st === 0) M.note('pgtr', t, M.root(ch.r, 36), .15 * I, u * 14); if (I > .5 && (st === 0 || st === 3) && bar % 2) M.chord('horn', t, M.tones(ch, 48), .17, u * 2.4);
    if (!o.lead && bar % 2 && st === 6) [0, 2, 4].forEach((p, i) => M.note('twang', t + p * u, M.root(ch.n[2 - i], 48), .4, u * 4, 'mel')); if (last && st >= 8) M.drum('tom', t, .16 + I * .2, 1.3 - st * .045); if (st === 12 && bar % 2) M.drum('anvil', t, .06 + I * .08); if (x.first && x.n) M.drum('crash', t, .15 + I * .2);
  },
  // Eclipse: tudo ao mesmo tempo, sem descanso
  epic(M, x) {
    const { t, st, bar, ch, o, u, last } = x, I = Math.max(.55, x.I), g = st % 4; if (has([0, 3, 6, 8, 11, 14], st)) M.drum('taiko', t, st === 0 ? .62 : .32); if (g === 0 || (I > .7 && g % 2 === 0)) M.drum('kick', t, g ? .34 : .56); if (st === 4 || st === 12) M.drum('snare', t, .36 + I * .1); M.drum('hat', t, g === 0 ? .1 : .06); if (bar % 4 === 0 && st === 0) M.drum('crash', t, .32); if (bar % 8 === 0 && st === 0) M.note('bell', t, 50, .34, 0);
    if (g !== 1) { M.note('ebass', t, M.root(ch.b, 33), g ? .3 : .42, u * 1.1, 'bs'); M.note('chug', t, M.root(ch.r, 38), (g ? .16 : .24) * (.6 + I * .5), 0); } if (st === 0) { M.note('pgtr', t, M.root(ch.r, 38), .15 + I * .05, u * 14); M.chord('strs', t, M.tones(ch, 57), .11, u * 15.6); if (o.lead !== 'chor') M.chord('chor', t, M.tones(ch, 55), .12, u * 15.6); }
    const A = M.tones(ch, 50, 5); if (g % 2 === 0 || I > .62) M.note('stac', t, A[[0, 2, 1, 2, 3, 2, 1, 2, 4, 3, 2, 3, 2, 1, 2, 1][st]], (g === 0 ? .24 : .17), u * 1.2); if (has([0, 3, 6], st) && bar % 4 === 3) M.chord('horn', t, M.tones(ch, 50), .18, u * 1.6); if (last && st >= 8) M.drum('tom', t, .22 + st * .014, 1.5 - st * .055); if (last && st === 0) M.drum('roll', t + u * 16 - 1.36, .3);
  },
};
