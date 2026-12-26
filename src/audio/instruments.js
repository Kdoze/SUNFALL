// Instrumentos da trilha, sintetizados na abertura do jogo: cordas, teclas, sopros, vozes e percussão do velho oeste.
import { SR, tone, nz } from './synth.js';
const PI2 = Math.PI * 2; let sd = 91; const rnd = () => (sd = (sd * 16807) % 2147483647) / 1073741823.5 - 1;
const buf = d => new Float32Array(d * SR | 0);
// Volume parecido entre todos: iguala a energia dos 200 ms mais fortes, com teto de pico
const lvl = o => { const w = Math.min(o.length, SR * .2 | 0); let e = 0, m = 0, p = 1e-6; for (let i = 0; i < o.length; i++) { e += o[i] * o[i]; if (i >= w) e -= o[i - w] * o[i - w]; if (e > m) m = e; const v = Math.abs(o[i]); if (v > p) p = v; } const k = Math.min(.25 / Math.sqrt(m / w + 1e-12), 1.3 / p); for (let i = 0; i < o.length; i++) o[i] *= k; return o; };
const lp = (o, f) => { const a = 1 - Math.exp(-PI2 * f / SR); let z = 0; for (let i = 0; i < o.length; i++) o[i] = z += (o[i] - z) * a; return o; };
const hp = (o, f) => { const a = 1 - Math.exp(-PI2 * f / SR); let z = 0; for (let i = 0; i < o.length; i++) { z += (o[i] - z) * a; o[i] -= z; } return o; };
const sat = (o, k) => { for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k); return o; };
const fade = (o, s = .15) => { const n = Math.min(o.length, s * SR | 0); for (let i = 0; i < n; i++) o[o.length - 1 - i] *= i / n; return o; };
// Corda pinçada (Karplus-Strong). A nota real é SR / (N − 0,5)
const KS = N => SR / (N - .5);
const ks = (o, N, { g = 1, br = .5, damp = .996, pick = .2, t = 0 }) => { const b = new Float32Array(N); let z = 0, j = 0; for (let i = 0; i < N; i++) { z += (rnd() - z) * br; b[i] = z; } const c = b.slice(), k = Math.max(1, N * pick | 0); for (let i = 0; i < N; i++) b[i] = c[i] - c[(i + k) % N] * .7; for (let i = t * SR | 0; i < o.length; i++) { const a = b[j], q = b[(j + 1) % N]; b[j] = (a + q) * .5 * damp; o[i] += a * g; j = (j + 1) % N; } return o; };
// Parciais que decaem cada um no seu tempo: piano, sinos, celesta
const part = (o, f, g, T, a = .001) => { const w = PI2 * f / SR; if (w > 2.9) return; const c = 2 * Math.cos(w), k = Math.exp(-1 / (T * SR)); let y1 = 0, y2 = -Math.sin(w), e = g; const n = a * SR; for (let i = 0; i < o.length; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; o[i] += y1 * e * (i < n ? i / n : 1); e *= k; } };
// Som sustentado: tabela de harmônicos lida por várias vozes desafinadas, com vibrato e abertura de brilho
const table = H => { const t = new Float32Array(2049); H.forEach((g, k) => { if (g) for (let i = 0; i < 2049; i++) t[i] += g * Math.sin(PI2 * (k + 1) * i / 2048 + k * k * .7); }); return t; };
const wt = (o, { f, H, D = H, v = [0], a = .05, vib = 0, vr = 5.2, vd = .3, bend = 0, bt = .07, open = .12, g = 1 }) => { const A = table(H), B = table(D); v.forEach((ct, q) => { let p = Math.abs(rnd()), inc = 0; const F = f * 2 ** (ct / 1200) / SR, R = vr * (1 + q * .037), ph = rnd() * 3; for (let i = 0; i < o.length; i++) { const x = i / SR; if (!(i & 15)) inc = F * (1 + vib * Math.min(1, x / vd) * Math.sin(PI2 * R * x + ph) + bend * Math.exp(-x / bt)); p += inc; if (p >= 1) p -= 1; const u = p * 2048, n = u | 0, r = u - n, m = Math.min(1, x / open); o[i] += ((A[n] + (A[n + 1] - A[n]) * r) * m + (B[n] + (B[n + 1] - B[n]) * r) * (1 - m)) * Math.min(1, x / a) * g / v.length; } }); return o; };
const har = (n, f) => Array.from({ length: n }, (_, k) => f(k + 1));
const form = (f0, n, F) => har(n, k => { let g = 0; for (const [c, w, a] of F) g += a * Math.exp(-(((k * f0 - c) / w) ** 2)); return g + .3 / k ** 2; });
const mk = (d, f) => () => { const o = buf(d); f(o); return lvl(fade(o, Math.min(.15, d * .3))); };
const piano = f0 => mk(f0 > 400 ? 2.2 : 3, o => { for (const ct of [-5, 6]) for (let k = 1; k <= 14; k++) part(o, f0 * 2 ** (ct / 1200) * k * Math.sqrt(1 + .00045 * k * k), (k === 7 ? .3 : 1) * Math.exp(-k * .24 * (f0 / 262) ** .4) / k ** .55, (2.1 / (1 + k * .5)) * (262 / f0) ** .5); nz(o, { d: .03, g: .5, lp: 3200, hp: 500 }); tone(o, { d: .05, f: 190, to: 120, g: .5 }); });
const strs = (f0, n) => mk(4.2, o => { wt(o, { f: f0, H: har(n, k => 1 / k ** 1.05 * (k > 9 ? .6 : 1)), D: har(6, k => 1 / k ** 1.7), v: [-13, -7, -2, 4, 9, 14], a: .14, vib: .0042, vd: .4, open: .35 }); nz(o, { d: 4, a: .15, g: .05, lp: 5200, hp: 1500, c: .2 }); lp(o, 5200); });
const marc = (f0, n) => mk(.5, o => { wt(o, { f: f0, H: har(n, k => 1 / k ** .85), v: [-11, -4, 3, 10], a: .012, open: .01 }); for (let i = 0; i < o.length; i++) o[i] *= Math.exp(-i / SR * 9); nz(o, { d: .05, g: .3, lp: 5500, hp: 1500 }); });
const choir = f0 => mk(4.4, o => { wt(o, { f: f0, H: form(f0, 20, [[680, 190, 1], [1080, 190, .7], [2650, 320, .2]]), D: form(f0, 12, [[420, 160, 1], [800, 160, .4]]), v: [-16, -9, -2, 5, 11, 17], a: .22, vib: .0065, vr: 4.7, vd: .5, open: .5 }); nz(o, { d: 4.2, a: .3, g: .07, lp: 2600, hp: 700, c: .3 }); });
const twang = N => mk(2.6, o => { ks(o, N, { br: .95, damp: .9978, pick: .09 }); ks(o, N, { br: .6, damp: .996, pick: .3, g: .5 }); sat(o, 2.2); for (let i = 0; i < o.length; i++) o[i] *= 1 - .32 * (.5 - .5 * Math.cos(i / SR * PI2 * 6.4)) * Math.min(1, i / SR * 3); lp(o, 4600); });
const nylon = N => mk(2.2, o => { ks(o, N, { br: .5, damp: .9965, pick: .24 }); ks(o, N, { br: .85, damp: .994, pick: .12, g: .35 }); nz(o, { d: .015, g: .12, lp: 4000, hp: 800 }); });
const D2 = 73.416, power = (d, br, damp) => o => { const q = buf(d); for (const [r, g] of [[1, 1], [1.4983, .8], [2, .7]]) ks(q, Math.round(SR / (D2 * r) + .5), { br, damp, g, pick: .15 }); sat(q, 7); lp(q, 3300); lp(q, 4200); hp(q, 85); o.set(q.subarray(0, o.length)); };

// Cada timbre tem uma ou mais regiões: [nota gravada em Hz, gerador]
export const INS = {
  piano: [[130.81, piano(130.81)], [261.63, piano(261.63)], [523.25, piano(523.25)]],
  acc: [[392, mk(3.6, o => { wt(o, { f: 392, H: [1, .62, .75, .4, .42, .2, .22, .1, .1, .05], v: [-9, 0, 10], a: .045, open: .1 }); nz(o, { d: 3.4, a: .05, g: .03, hp: 1500, lp: 5000, c: .2 }); })]],
  harm: [[523.25, mk(3, o => { wt(o, { f: 523.25, H: [1, .6, .8, .42, .4, .2, .16, .08], D: [1, .3, .3], v: [0, 7], a: .035, vib: .009, vr: 5.4, vd: .45, bend: -.028, bt: .06 }); nz(o, { d: 2.9, a: .03, g: .12, hp: 900, lp: 4200, c: .4 }); })]],
  whis: [[784, mk(2.6, o => { wt(o, { f: 784, H: [1, .05, .02], v: [0], a: .05, vib: .011, vr: 5.7, vd: .35, bend: -.035, bt: .05 }); nz(o, { d: 2.5, a: .04, g: .16, lp: 2600, hp: 1100, c: .4 }); })]],
  fid: [[440, mk(2.8, o => { wt(o, { f: 440, H: har(14, k => [1, .8, .9, .5, .6, .3, .35, .2, .2, .12][k - 1] || .06), D: [1, .5, .3], v: [0, 4], a: .04, vib: .011, vr: 5.9, vd: .3, bend: -.02, bt: .04 }); nz(o, { d: 2.6, a: .02, g: .08, hp: 1800, lp: 6000, c: .3 }); })]],
  trp: [[440, mk(2.8, o => { wt(o, { f: 440, H: [.55, .9, 1, .85, .6, .42, .28, .18, .1, .06], D: [1, .5, .2, .08], v: [0, 6], a: .02, vib: .007, vr: 5.6, vd: .5, bend: -.012, bt: .03, open: .05 }); nz(o, { d: .05, g: .2, lp: 5000, hp: 900 }); })]],
  horn: [[196, mk(3.4, o => { wt(o, { f: 196, H: [.8, 1, .85, .7, .5, .36, .25, .17, .11, .07, .04], D: [1, .5, .22, .08], v: [-8, -2, 5, 9], a: .035, vib: .003, open: .1 }); })]],
  strs: [[196, strs(196, 18)], [440, strs(440, 12)]],
  stac: [[146.83, marc(146.83, 20)], [293.66, marc(293.66, 14)]],
  chor: [[164.81, choir(164.81)], [329.63, choir(329.63)]],
  gtr: [[KS(217), nylon(217)], [KS(108), nylon(108)]],
  twang: [[KS(290), twang(290)], [KS(145), twang(145)], [KS(72), twang(72)]],
  banjo: [[KS(80), mk(.9, o => { ks(o, 80, { br: 1, damp: .989, pick: .07 }); hp(o, 240); nz(o, { d: .02, g: .3, lp: 2600, hp: 500 }); })]],
  bass: [[KS(436), mk(1.5, o => { ks(o, 436, { br: .28, damp: .9985, pick: .3 }); part(o, KS(436), .8, .5, .004); part(o, KS(436) * 2, .5, .3); nz(o, { d: .025, g: .15, lp: 1500 }); })]],
  ebass: [[KS(436), mk(1.2, o => { ks(o, 436, { br: .8, damp: .997, pick: .1 }); part(o, KS(436), .9, .5, .003); sat(o, 2.4); lp(o, 1900); })]],
  pgtr: [[D2, mk(2.8, power(2.8, .9, .9985))]], chug: [[D2, mk(.26, o => { power(.26, .55, .985)(o); for (let i = 0; i < o.length; i++) o[i] *= Math.exp(-i / SR * 13); })]],
  bell: [[392, mk(3.6, o => { for (const [r, g, T] of [[.5, .5, 1.6], [1, 1, 1.4], [1.19, .5, .9], [1.5, .4, .8], [2, .7, .8], [2.52, .3, .5], [2.66, .3, .4], [4.1, .25, .25]]) part(o, 392 * r, g, T); })]],
  cel: [[784, mk(1.8, o => { for (const [r, g, T] of [[1, 1, .6], [2.003, .35, .4], [4.02, .3, .12], [6.7, .12, .05]]) part(o, 784 * r, g, T); nz(o, { d: .01, g: .2, hp: 2500 }); })]],
};
export const DRUM = {
  kick: mk(.4, o => { tone(o, { d: .34, f: 150, to: 46, k: 9, g: 1.3 }); nz(o, { d: .012, g: .5, lp: 4200 }); sat(o, 1.4); }), stomp: mk(.5, o => { tone(o, { d: .3, f: 92, to: 48, g: 1.2 }); nz(o, { d: .16, g: .7, lp: 500 }); nz(o, { t: .02, d: .1, g: .25, lp: 2200, hp: 300 }); }),
  snare: mk(.34, o => { nz(o, { d: .26, g: 1, lp: 8200, hp: 900 }); tone(o, { d: .12, f: 230, to: 165, g: .8 }); }), big: mk(1, o => { nz(o, { d: .85, g: .9, lp: 5200, lt: 1500, hp: 300, c: 6 }); tone(o, { d: .3, f: 190, to: 110, g: 1.1 }); }), brush: mk(.24, o => nz(o, { d: .22, a: .03, g: 1, lp: 7000, hp: 1700, c: 4 })), rim: mk(.09, o => { tone(o, { d: .05, f: 900, to: 700, g: 1, w: 'tri' }); nz(o, { d: .02, g: .5, hp: 1500 }); }),
  clap: mk(.3, o => { for (const t of [0, .011, .023]) nz(o, { t, d: .1, g: 1, lp: 4800, hp: 900 }); }), hat: mk(.07, o => nz(o, { d: .06, g: 1, hp: 6500, lp: 13000 })), shk: mk(.1, o => nz(o, { d: .09, a: .02, g: 1, hp: 4000, lp: 11000 })), tamb: mk(.2, o => { nz(o, { d: .16, a: .004, g: .8, hp: 5200, lp: 13000 }); for (const f of [6200, 7300, 8900]) tone(o, { d: .15, f, g: .16 }); }),
  tom: mk(.7, o => { tone(o, { d: .6, f: 118, to: 70, g: 1.2 }); nz(o, { d: .06, g: .4, lp: 1600 }); }), taiko: mk(1.2, o => { tone(o, { d: 1.1, f: 88, to: 44, g: 1.4, k: 6 }); nz(o, { d: .2, g: .6, lp: 700 }); nz(o, { d: .02, g: .4, lp: 3000 }); }),
  crash: mk(2.6, o => { nz(o, { d: 2.5, g: 1, hp: 3200, lp: 13000, c: 5 }); for (const f of [3300, 4700, 6100, 7900]) tone(o, { d: 1.6, f, g: .07, fm: .4, fr: 1.7 }); }), roll: mk(1.4, o => { for (let t = 0, k = 0; t < 1.32; t += .052, k++) nz(o, { t, d: .09, g: .15 + (t / 1.32) ** 1.6, lp: 6800, hp: 600 }); }),
  cast: mk(.1, o => { tone(o, { d: .05, f: 1300, to: 1000, g: 1 }); tone(o, { t: .028, d: .05, f: 1500, to: 1200, g: .7 }); }), clop: mk(.09, o => { tone(o, { d: .07, f: 620, to: 480, g: 1, c: 7 }); tone(o, { d: .05, f: 1240, g: .3, c: 7 }); }), tick: mk(.06, o => { tone(o, { d: .03, f: 2400, to: 2000, g: .8 }); nz(o, { d: .012, g: .7, hp: 2500 }); }),
  anvil: mk(1, o => { for (const [r, g, T] of [[1, 1, .3], [2.76, .8, .22], [5.4, .5, .12], [8.9, .3, .06]]) part(o, 610 * r, g, T); nz(o, { d: .02, g: .6, hp: 2000 }); }), whip: mk(.5, o => { nz(o, { d: .22, a: .16, g: .25, lp: 900, lt: 6500, hp: 500, q: 2, c: .5 }); nz(o, { t: .22, d: .2, g: 1.6, lp: 11000, hp: 1300, c: 8 }); }),
};
