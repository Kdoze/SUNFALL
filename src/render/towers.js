// Torres de defesa: cada tipo tem silhueta própria e cada time tem o seu desenho (Sol: latão, tijolo e raios; Eclipse: ametista, chifres e luas).
// Todas têm quatro estados: 0 íntegra, 1 danificada, 2 em ruínas, 3 destruída. A frente do modelo é -Z.
import { GB } from './gfx.js';
import { P } from './props.js';
import { RNG } from '../core/math.js';
const PI = Math.PI, C = Math.cos, S = Math.sin, ring = (n, f, a0 = 0) => { for (let i = 0; i < n; i++) f(a0 + i / n * PI * 2, i); };
export const TC = [{ t: 0, a: 0xe8a33d, b: 0xc0632d, d: 0x6b4415, m: 0xc89a50, s: 0xcfa87a, r: 0xb5602e, g: 0xffb648, k: 0xb8704a }, { t: 1, a: 0x9b6bd6, b: 0x6b3f86, d: 0x3a2a4a, m: 0x8a7a94, s: 0x9a8494, r: 0x4a3060, g: 0xb98aff, k: 0x6e5880 }];
const IRON = 0x4a4048, LIP = 0x6a4530;

// ---------- Peças comuns ----------
const crackGlow = (b, c, L) => { b.set('plain', c.g, 1.6); for (const [x, y, z, l, a, ry] of L) b.at(x, y, z, 0, ry || 0, a, () => { b.box(0, 0, 0, .035, l, .02, { nb: 1 }); b.at(.03, l * .5, 0, 0, 0, .8, () => b.box(.1, .1, 0, .02, l * .4, .02, { nb: 1 })); }); };
// Emblema voltado para -Z: sol raiado ou lua crescente
function emblem(b, c, r, glow = 1.6) {
  b.at(0, 0, 0, -PI / 2, 0, 0, () => {
    if (!c.t) {
      b.set('gold', c.m, .08); b.loft([[-.05 * r, .52 * r], [.09 * r, .56 * r], [.13 * r, .46 * r]], 14);
      ring(12, (a, i) => b.at(C(a) * r * .5, .02, S(a) * r * .5, 0, -a, -PI / 2, () => b.loft([[0, .06 * r, .13 * r], [(i % 2 ? .38 : .62) * r, .012, .012]], 4, { flat: 1 })));
      b.set('plain', c.g, glow); b.loft([[.1 * r, .36 * r], [.2 * r, .26 * r], [.22 * r, .02]], 12);
    } else {
      b.set('gold', c.a, .12); b.tube(Array.from({ length: 13 }, (_, i) => { const q = -PI / 2 + (i / 12 - .5) * 4.5; return [C(q) * r * .84, .02, S(q) * r * .84]; }), t => r * (.03 + .19 * S(PI * t)), 6);
      b.set('crystal', c.g, glow); b.at(0, .05, r * .16, 0, 0, 0, () => b.loft([[-.12 * r, .1 * r], [.02 * r, .26 * r], [.16 * r, .1 * r], [.2 * r, .01]], 6, { flat: 1 }));
    }
  });
}
// Canhão deitado apontando para -Z; o comprimento parte da culatra em z = 0
function gun(b, c, r, L, glow, o = {}) {
  b.at(0, 0, 0, -PI / 2, 0, 0, () => {
    b.set('metal', o.col ?? IRON); b.loft([[-r * 1.5, r * .5], [-r * 1.2, r * 1.15], [L * .22, r * 1.12], [L * .3, r * .9], [L * .84, r * .7], [L * .86, r * 1.02], [L, r * 1.02], [L, r * .68]], 14, { cap: 'bottom' });
    b.set('gold', c.m); for (const y of [L * .06, L * .5]) b.loft([[y, r * (y > L * .3 ? .92 : 1.2)], [y + r * .32, r * (y > L * .3 ? .9 : 1.2)]], 14);
    b.set('crystal', c.g, glow); b.loft([[L * .92, r * .66], [L * .97, r * .5]], 10);
  });
}
const flag = (b, c, x, y, z, ry, s) => b.at(x, y, z, 0, ry, 0, s, () => P.banner(b, { side: c.t }));
function flame(b, c, y, s, lit) {
  b.set('gold', c.m); b.loft([[y, .16 * s], [y + .2 * s, .4 * s], [y + .32 * s, .4 * s], [y + .32 * s, .3 * s]], 8, { cap: 'bottom' }); b.set('plain', lit ? c.g : 0x2a2024, lit ? 2.2 : 0); b.loft([[y + .24 * s, .29 * s], [y + .55 * s, .24 * s], [y + 1.05 * s, .02]], 6, { flat: 1 });
}
function rubble(b, c, r, h) {
  const R = new RNG(7); b.us = .5; for (let i = 0; i < 16; i++) { const a = R.next() * 6.28, q = R.next() * r; b.set(i % 3 ? 'stone' : 'metal', i % 3 ? c.s : c.r); b.r *= .6; b.g *= .55; b.b *= .55; b.at(C(a) * q, R.range(.2, .5) * h, S(a) * q, R.range(-.6, .6), R.next() * 6, R.range(-.6, .6), () => b.box(0, 0, 0, R.range(.25, .7), R.range(.15, .5), R.range(.25, .6), { b: .08 })); }
  b.set('gold', c.m); b.at(r * .3, .5, 0, .3, 0, 1.1, () => b.tube([[0, -.5, 0], [.1, 1, 0], [.4, 2.2, 0]], .13, 6)); b.at(-r * .35, .55, r * .2, 1.2, .6, 0, () => emblem(b, c, r * .34, .4)); b.set('plain', c.g, .7); for (let i = 0; i < 5; i++) b.box(R.range(-r, r) * .6, .32, R.range(-r, r) * .6, .12, .05, .1, { nb: 1 });
}

const S3 = {
  // ---------- Sentinela: farol de vigia com o cristal à mostra ----------
  sentinel(b, c, d) {
    b.us = .5; b.set('stone', c.s); b.loft([[-1.2, 2.05], [.18, 2.05], [.32, 1.85], [.46, 1.85], [.62, 1.45]], 8, { flat: 1 }); if (d > 2) return rubble(b, c, 2, .9);
    ring(4, (a, i) => { if (d === 2 && i === 1) return; b.at(C(a) * 1.5, 0, S(a) * 1.5, 0, -a, 0, () => { b.set('stone', c.s); b.box(0, .72, 0, .26, .78, .34, { b: .07, tx: .7 }); b.set('gold', c.m); b.loft([[1.46, .2], [1.54, .25], [1.62, .12], [1.86, .02]], 6); }); }, PI / 4);
    b.set('brick', c.k); b.loft([[.55, 1.28], [.85, 1.16], [2.85, .9], [3.0, 1.06], [3.2, 1.06]], 8, { flat: 1 }); b.set('metal', c.r); for (const y of [.98, 2.62]) b.loft([[y - .09, 1.22 - y * .1], [y + .09, 1.2 - y * .1]], 16); b.set('gold', c.m); b.loft([[3.02, 1.1], [3.14, 1.1]], 16);
    ring(4, (a, i) => b.at(C(a) * 1.03, 1.82, S(a) * 1.03, 0, -a, -.12, () => { b.set('gold', c.m); b.box(0, 0, 0, .05, .56, .24, { b: .02 }); b.set('plain', c.g, d === 2 && i ? .15 : 1.2); b.box(.045, -.04, 0, .03, .42, .14, { nb: 1 }); }));
    // Câmara do cristal
    b.set('crystal', c.g, d === 2 ? .7 : 1.9); b.loft([[3.2, .22], [3.65, .5], [4.2, .5], [4.75, .2]], 6, { flat: 1 }); ring(4, (a, i) => { if (d === 2 && i === 3) return; b.set('metal', c.r); b.tube(c.t ? [[C(a) * .9, 3.15, S(a) * .9], [C(a) * 1.12, 3.7, S(a) * 1.12], [C(a) * .98, 4.3, S(a) * .98], [C(a) * .7, 4.8, S(a) * .7]] : [[C(a) * .92, 3.15, S(a) * .92], [C(a) * .86, 4.0, S(a) * .86], [C(a) * 1.02, 4.8, S(a) * 1.02]], .1, 6); }, PI / 4);
    // Varanda ameada
    b.set('stone', c.s); b.loft([[4.68, .85], [4.98, 1.5], [5.1, 1.64], [5.28, 1.64], [5.3, 1.3]], 8, { flat: 1 }); b.set('gold', c.m); b.loft([[5.12, 1.68], [5.22, 1.68]], 8); ring(8, (a, i) => { if ((d && i === 3) || (d === 2 && i % 3 === 0)) return; b.set('stone', c.s); b.at(C(a) * 1.46, 5.46, S(a) * 1.46, 0, -a, 0, () => { b.box(0, 0, 0, .13, .22, .24, { b: .04, tx: .8 }); if (c.t) { b.set('gold', c.a); b.loft([[.2, .08], [.52, .01]], 4); } }); }, PI / 8);
    flag(b, c, 0, 5.02, -1.52, PI, .62); if (d < 2) flag(b, c, 0, 5.02, 1.52, 0, .62); if (d) crackGlow(b, c, [[1.0, 2.2, .35, .7, .3, PI / 2], [-.5, 1.5, .95, .6, -.3, 0], [.45, 2.4, -.86, .6, .2, 0]]);
  },
  sentinelHead(b, c, d) {
    b.us = .8; b.set('metal', IRON); b.loft([[-.66, .86], [-.42, .96], [-.26, .78], [-.2, .4]], 14); b.set('gold', c.m); b.loft([[-.5, .98], [-.42, .99]], 14); for (const s of [-1, 1]) if (!(d === 2 && s > 0)) b.at(s * .6, .1, .02, 0, 0, s * -.08, () => { b.set('metal', c.r); b.box(0, 0, 0, .1, .52, .34, { b: .05, tz: .55 }); b.set('gold', c.m); b.at(s * .1, .3, 0, 0, 0, s * -PI / 2, () => b.loft([[0, .17], [.07, .12]], 8)); });
    b.at(0, .34, .1, 0, 0, 0, () => gun(b, c, .36, 1.75, d === 2 ? 1 : 2.2, { col: c.t ? 0x54465e : 0x5e4a44 })); b.at(0, .5, .62, d === 2 ? .25 : 0, 0, d === 2 ? .3 : 0, () => { emblem(b, c, c.t ? 1.32 : 1.22, 1.4); b.set('metal', IRON); b.at(0, 0, .1, -PI / 2, 0, 0, () => b.loft([[-.2, .3], [0, .5]], 10)); });
  },
  // ---------- Guardião: xerife de ferro (Sol) ou cavaleiro da lua (Eclipse) ----------
  guardian(b, c, d) {
    b.us = .5; b.set('stone', c.s); b.loft([[-1.2, 2.55], [.2, 2.55], [.34, 2.32], [.56, 2.32], [.66, 2.0]], 8, { flat: 1 }); if (d > 2) return rubble(b, c, 2.6, 1); b.set('gold', c.m); b.loft([[.24, 2.44], [.34, 2.44]], 8); ring(4, (a, i) => { if (d === 2 && i < 2) return; b.at(C(a) * 2.05, 0, S(a) * 2.05, 0, 0, 0, () => { b.set('stone', c.s); b.loft([[.5, .26], [1.05, .2], [1.12, .28], [1.22, .28]], 6, { flat: 1 }); flame(b, c, 1.2, .55, !(d && i === 1)); }); }, PI / 4);
    for (const s of [-1, 1]) {
      b.set('metal', IRON); b.box(s * .74, .84, -.14, .42, .2, .66, { b: .09, tz: .8 }); b.set('gold', c.m); b.box(s * .74, .86, -.74, .3, .13, .1, { b: .05 }); b.set('metal', c.r); b.loft([[.96, .38, .42, s * .74, -.02], [1.08, .46, .5, s * .74, -.02], [1.72, .36, .4, s * .68, 0], [1.8, .28, .3, s * .67, 0]], 12, { sq: 2.8 }); b.set('gold', c.m); b.loft([[1.06, .48, .52, s * .74, -.02], [1.15, .475, .51, s * .74, -.02]], 12, { sq: 2.8 }); b.at(s * .68, 1.78, -.36, -PI / 2, 0, 0, () => b.loft([[-.06, .26], [.08, .22], [.18, .06]], c.t ? 5 : 10, { flat: c.t })); b.set('metal', IRON); b.loft([[1.7, .25, .27, s * .66, 0], [2.3, .3, .32, s * .5, 0]], 10);
    }
    b.set('metal', IRON); b.loft([[2.1, .6, .5], [2.36, .82, .64], [2.6, .74, .58], [2.68, .5, .4]], 14); b.set('gold', c.m); b.loft([[2.4, .85, .67], [2.52, .82, .65]], 14); b.at(0, 2.46, -.68, 0, 0, 0, () => emblem(b, c, .26, 1.2));
    // Abas do casaco de placas
    for (const [a, h] of [[.15, .62], [.85, .74], [1.57, .8], [2.29, .74], [2.99, .62]]) if (!(d === 2 && a > 2)) b.at(C(a) * .84, 2.36, S(a) * .7, 0, PI / 2 - a, 0, () => b.at(0, 0, 0, -.22, 0, 0, () => { b.set('metal', c.b); b.box(0, -h * .5, 0, .3, h * .55, .05, { b: .03 }); b.set('gold', c.m); b.box(0, -h * 1.02, .01, .31, .05, .06, { b: .02 }); }));
    if (d) crackGlow(b, c, [[.8, 1.4, -.5, .3, .3, 0], [-.7, 1.3, .44, .3, -.2, 0]]);
  },
  guardianHead(b, c, d) {
    b.us = .7; b.set('metal', c.r); b.loft([[-1.42, .68, .56], [-1.18, .94, .78], [-.4, 1.3, .98], [-.02, 1.16, .84], [.16, .6, .5]], 16, { sq: 2.7 }); b.set('gold', c.m); b.loft([[-1.24, .96, .8], [-1.1, 1.0, .83]], 16, { sq: 2.7 }); b.loft([[-.44, 1.325, 1.0], [-.33, 1.32, .995]], 16, { sq: 2.7 }); b.at(0, -.74, -.96, -.12, 0, 0, () => emblem(b, c, .5, d === 2 ? .6 : 2));
    if (!c.t) { b.set('leather', 0x5a3420); b.tube([[-.92, .0, -.56], [-.58, -.4, -.99], [.3, -1.0, -.98], [.82, -1.24, -.68]], .1, 5); b.set('gold', c.a); for (let i = 0; i < 5; i++) b.at(-.86 + i * .13, -.24 - i * .1, -.96 - i * .035, .2, 0, .9, () => b.loft([[-.12, .045], [.06, .045], [.15, .012]], 6)); } else for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { b.set('gold', c.a); b.at(s * (.62 + i * .24), .08 - i * .12, -.5 + i * .1, -.5, 0, s * -(.25 + i * .25), () => b.loft([[0, .1], [.42 - i * .06, .01]], 5, { flat: 1 })); }
    // Cabeça
    b.set('metal', IRON); b.loft([[.1, .3, .32], [.24, .38, .42, 0, -.06], [.66, .4, .45, 0, -.08], [.84, .3, .34, 0, -.06]], 12, { sq: 2.6 }); b.set('plain', c.g, 2.6); if (c.t) for (const s of [-1, 1]) b.at(s * .16, .5, -.52, 0, 0, s * .3, () => b.box(0, 0, 0, .11, .04, .03, { nb: 1 })); else b.box(0, .5, -.52, .27, .055, .03, { nb: 1 }); b.set('gold', c.m); b.box(0, .27, -.48, .2, .07, .05, { b: .03 });
    if (!c.t) { b.at(0, .72, -.06, -.08, 0, 0, () => { b.set('metal', 0x7a4426); b.loft([[-.02, .86, .98], [.05, .92, 1.04], [.1, .5, .56]], 18, { ds: 1, warp: (t, j) => 1 + (j < 2 ? .05 * C(t * 2) : 0) }); for (const s of [-1, 1]) b.at(s * .84, .08, 0, 0, 0, s * .75, () => b.box(0, 0, 0, .14, .035, .62, { b: .03, tz: .9 })); b.loft([[.06, .48, .54], [.5, .4, .46], [.62, .3, .38], [.6, .1, .2]], 14); b.set('gold', c.a, .1); b.loft([[.1, .5, .56], [.2, .485, .545]], 14); b.at(0, .3, -.5, .1, 0, 0, () => emblem(b, c, .19, 1.4)); }); }
    else { b.set('metal', c.r); b.loft([[.62, .46, .5, 0, -.05], [.86, .4, .44, 0, -.03], [1.06, .2, .24, 0, .04], [1.14, .03, .03, 0, .06]], 12); for (const s of [-1, 1]) if (!(d === 2 && s > 0)) { b.set('gold', c.a); b.tube([[s * .32, .74, 0], [s * .82, .9, .02], [s * .98, 1.34, 0], [s * .7, 1.82, -.04]], t => .13 * (1 - t * .88), 7); } b.set('crystal', c.g, 1.6); b.at(0, .92, -.42, -.7, 0, 0, () => b.loft([[-.08, .06], [.04, .11], [.2, .01]], 5, { flat: 1 })); }
    // Braço direito: canhão rotativo
    b.at(1.46, -.28, 0, 0, 0, 0, () => { b.set('metal', c.r); b.loft([[-.38, .36], [-.3, .5], [.08, .52], [.4, .3], [.46, .08]], 12); b.set('gold', c.m); b.loft([[-.34, .51], [-.24, .53]], 12); b.set('metal', IRON); b.loft([[-.7, .2], [-.3, .24]], 9); b.at(0, -.66, -.1, 0, 0, 0, () => { b.box(0, 0, .1, .32, .3, .5, { b: .08 }); b.at(0, 0, 0, -PI / 2, 0, 0, () => { b.set('metal', 0x5e5058); ring(6, a => b.at(C(a) * .2, 0, S(a) * .2, 0, 0, 0, () => b.loft([[.2, .075], [1.6, .075]], 6))); b.set('gold', c.m); for (const y of [.42, .98, 1.46]) b.loft([[y, .33], [y + .12, .33]], 12); b.set('plain', c.g, d === 2 ? .8 : 2); b.loft([[1.52, .14], [1.6, .08]], 8); }); b.set('gold', c.a); b.at(.1, -.3, .16, 0, 0, PI / 2, () => b.loft([[-.2, .26], [.2, .26]], 12)); }); });
    // Braço esquerdo: pavês
    if (d < 2) b.at(-1.42, -.28, 0, 0, 0, 0, () => { b.set('metal', c.r); b.loft([[-.38, .34], [-.3, .48], [.08, .5], [.4, .28], [.46, .08]], 12); b.set('gold', c.m); b.loft([[-.34, .49], [-.24, .51]], 12); b.set('metal', IRON); b.loft([[-.8, .18], [-.3, .22]], 9); b.at(-.12, -.66, -.62, 0, .22, 0, () => { b.set('gold', c.m); b.box(0, 0, .02, .84, 1.22, .06, { b: .05, tx: .92 }); b.box(0, -1.32, .02, .5, .2, .06, { b: .05 }); b.set('metal', c.b); b.box(0, .02, -.04, .74, 1.1, .08, { b: .05, tx: .92 }); b.at(0, .2, -.14, 0, 0, 0, () => emblem(b, c, .52, 1.3)); b.set('gold', c.a); for (const y of [-.8, .98]) b.box(0, y, -.12, .7, .06, .04, { b: .02 }); if (d) { b.set('plain', 0x1c1418); b.box(.3, -.45, -.13, .18, .03, .02, { nb: 1 }); b.box(.2, -.55, -.13, .03, .16, .02, { nb: 1 }); } }); });
    for (const s of [-1, 1]) if (!(d === 2 && s < 0)) { b.set('metal', 0xa85a38); b.loft([[-.5, .13, .13, s * .46, .82], [.62, .11, .11, s * .54, .96], [.64, .17, .17, s * .54, .96], [.82, .16, .16, s * .54, .96]], 9); }
  },
  // ---------- Bastião: fortim hexagonal com torretas, portão e cúpula de canhões gêmeos ----------
  bastion(b, c, d) {
    b.us = .4; b.set('stone', c.s); if (d > 2) { b.loft([[-1.2, 3.3], [.28, 3.3], [.44, 3.02]], 6, { flat: 1 }); ring(6, (a, i) => b.at(C(a) * 2.7, .3, S(a) * 2.7, S(i * 3) * .14, -a, C(i * 2) * .14, () => { b.set('stone', c.s); b.loft([[0, .58], [.3, .5], [.45 + (i * 5 % 4) * .22, .43], [.6 + (i * 5 % 4) * .24, .2]], 6, { flat: 1 }); })); b.at(.5, .55, -.4, 0, .7, .62, () => { b.set('metal', c.b); b.loft([[-.5, 1.6], [-.1, 1.62], [.4, 1.2], [.7, .5]], 12, { flat: 1 }); }); return rubble(b, c, 3.2, 1.2); }
    b.loft([[-1.2, 3.3], [.28, 3.3], [.44, 3.02], [2.45, 2.62], [2.62, 2.86], [2.95, 2.86], [3.05, 2.5]], 6, { flat: 1 });
    b.set('gold', c.m); b.loft([[2.7, 2.92], [2.84, 2.92]], 6); b.loft([[.42, 3.08], [.54, 3.05]], 6); b.set('brick', c.k); b.loft([[3.0, 2.16], [4.55, 1.88]], 12, { flat: 1 }); b.set('stone', c.s); b.loft([[4.5, 1.9], [4.78, 2.3], [5.08, 2.3], [5.14, 1.9]], 12, { flat: 1 }); b.set('gold', c.m); b.loft([[4.84, 2.34], [4.95, 2.34]], 12); b.loft([[3.12, 2.24], [3.24, 2.22]], 12);
    ring(12, (a, i) => { if ((d && i % 5 === 1) || (d === 2 && i % 3 === 0)) return; b.set('stone', c.s); b.at(C(a) * 2.12, 5.28, S(a) * 2.12, 0, -a, 0, () => b.box(0, 0, 0, .15, .26, .3, { b: .05, tx: .8 })); }, PI / 12);
    ring(6, (a, i) => { const gone = d === 2 && i % 3 === 1; b.at(C(a) * 2.78, 0, S(a) * 2.78, 0, -a, 0, () => { b.set('stone', c.s); if (gone) { b.loft([[0, .56], [.35, .5], [1.3, .46], [1.55, .2]], 6, { flat: 1 }); return; } b.loft([[0, .58], [.35, .5], [2.75, .42], [2.95, .56], [3.35, .56], [3.36, .4]], 6, { flat: 1 }); b.set('metal', c.r); b.loft([[1.5, .47], [1.72, .465]], 6); if (c.t) { b.set('gold', c.a); b.loft([[3.36, .42], [3.6, .3], [4.5, .02]], 6, { flat: 1 }); b.set('plain', c.g, d && i === 2 ? 0 : 1.8); b.loft([[3.02, .575], [3.2, .575]], 6); } else { flame(b, c, 3.34, 1.05, !(d && i === 2)); } }); });
    ring(6, (a, i) => b.at(C(a) * 2.06, 3.88, S(a) * 2.06, 0, -a, -.12, () => { b.set('gold', c.m); b.box(0, 0, 0, .05, .44, .28, { b: .02 }); b.set('plain', c.g, d === 2 && i % 2 ? .2 : 1.3); b.box(.05, -.02, 0, .03, .32, .17, { nb: 1 }); }), PI / 6);
    // Portão
    b.at(0, 0, -2.42, -.14, 0, 0, () => { b.set('stone', c.s); for (const s of [-1, 1]) b.box(s * .98, 1.25, 0, .2, 1.3, .26, { b: .06 }); b.box(0, 2.5, 0, 1.24, .2, .3, { b: .06 }); b.set('planks', LIP); b.box(0, 1.2, -.02, .8, 1.15, .14, { b: .04, rv: 1 }); b.set('metal', IRON); for (const y of [.55, 1.95]) b.box(0, y, -.17, .82, .09, .05, { b: .02 }); b.box(0, 1.2, -.17, .04, 1.1, .04, { b: .01 }); b.at(0, 1.28, -.24, 0, 0, 0, () => emblem(b, c, .5, 1.3)); });
    for (const s of [-1, 1]) { const a = -PI / 2 + s * PI / 3; if (d === 2 && s > 0) continue; flag(b, c, C(a) * 2.6, 2.62, S(a) * 2.6, Math.atan2(C(a), S(a)), .72); } if (d) crackGlow(b, c, [[2.2, 1.6, -1.3, .8, .3, -.9], [-2.3, 1.4, 1.35, .8, -.3, -.9], [.5, 3.9, 1.98, .5, .2, 0]]);
  },
  bastionHead(b, c, d) {
    b.us = .6; b.set('metal', IRON); b.loft([[-1.75, 1.62], [-1.55, 1.78], [-1.4, 1.62]], 16); b.set('metal', c.b); b.loft([[-1.42, 1.62], [-1.05, 1.8], [-.3, 1.68], [.3, 1.2], [.66, .5], [.7, .3]], 16); b.set('gold', c.m); b.loft([[-1.08, 1.84], [-.9, 1.83]], 16); ring(8, (a, i) => { if (d === 2 && i % 3 === 0) return; b.tube([[C(a) * 1.8, -1.0, S(a) * 1.8], [C(a) * 1.7, -.3, S(a) * 1.7], [C(a) * 1.22, .3, S(a) * 1.22], [C(a) * .5, .7, S(a) * .5]], .065, 5); }, PI / 8);
    b.set('gold', c.m); b.loft([[.62, .52], [.78, .46], [.86, .2]], 12); b.at(0, c.t ? 1.35 : 1.42, 0, 0, 0, d === 2 ? .35 : 0, () => { emblem(b, c, .82, 1.7); b.at(0, 0, .02, 0, PI, 0, () => emblem(b, c, .8, 1.7)); }); b.set('metal', IRON); b.cyl(0, .7, .02, .12, 1.1, .1, 8);
    for (const s of [-1, 1]) if (!(d === 2 && s < 0)) { b.set('metal', c.r); b.box(s * .72, -.42, -1.35, .52, .5, .3, { b: .1 }); b.at(s * .72, -.4, -1.1, 0, 0, 0, () => gun(b, c, .42, 2.1, 1.8)); } b.set('metal', c.r); b.box(0, .02, -1.42, .42, .22, .26, { b: .07 }); b.set('plain', c.g, 2.2); b.box(0, .04, -1.68, .3, .07, .03, { nb: 1 });
  },
  // ---------- Gerador e Coração ----------
  generator(b, c, d) {
    b.us = .5; b.set('stone', c.s); b.loft([[-1, 2.5], [.25, 2.5], [.4, 2.3]], 12, { flat: 1 }); if (d > 2) return rubble(b, c, 2.4, 1); b.set('metal', IRON); b.loft([[.4, 1.9], [1.1, 1.8], [1.2, 1.5]], 16); b.set('gold', c.m); b.loft([[.95, 1.88], [1.08, 1.86]], 16); b.loft([[.42, 2.0], [.54, 1.98]], 16);
    ring(4, (a, i) => { if (d === 2 && i === 0) return; b.at(C(a) * 1.55, 0, S(a) * 1.55, 0, -a, 0, () => { b.set('metal', c.r); b.tube([[.2, .4, 0], [.35, 2.2, 0], [0, 4.0, 0], [-.6, 4.5, 0]], .17, 7); b.set('gold', c.m); b.loft([[2.0, .26, .26, .32], [2.25, .26, .26, .32]], 9); }); }, PI / 4);
    ring(4, (a, i) => { if (d && i === 2) return; b.at(C(a) * 1.78, 0, S(a) * 1.78, 0, -a, 0, () => { b.set('metal', 0xa85a38); b.tube([[-.1, 1.0, 0], [.34, 1.05, 0], [.42, .7, 0], [.42, .3, 0]], .1, 6); b.set('gold', c.m); b.at(.2, 1.06, 0, 0, 0, 0, () => { b.loft([[.08, .03], [.26, .03]], 5); b.tube(Array.from({ length: 9 }, (_, k) => [C(k / 8 * PI * 2) * .14, .27, S(k / 8 * PI * 2) * .14]), .025, 5); }); b.set('plain', c.g, 1.3); b.box(.04, .78, 0, .03, .1, .22, { nb: 1 }); }); });
    b.set('metal', c.r); b.loft([[4.35, .8], [4.55, .95], [4.8, .8], [5.05, .25]], 14); b.set('crystal', c.g, d === 2 ? .8 : 2); b.loft([[1.2, .5], [1.6, .85], [3.4, .85], [4.3, .55]], 10, { flat: 1 }); b.at(0, 5.5, 0, 0, 0, d === 2 ? .4 : 0, () => { emblem(b, c, .56, 1.6); b.at(0, 0, .02, 0, PI, 0, () => emblem(b, c, .54, 1.6)); }); if (d) crackGlow(b, c, [[1.86, .8, 0, .3, .3, PI / 2]]);
  },
  generatorHead(b, c) { b.us = 1; b.set('gold', c.m, .1); for (const [r, a] of [[1.35, .3], [1.6, -.35]]) b.at(0, 0, 0, a, 0, a, () => { b.tube(Array.from({ length: 25 }, (_, i) => [C(i / 24 * PI * 2) * r, 0, S(i / 24 * PI * 2) * r]), .06, 6); ring(3, q => b.blob(C(q) * r, 0, S(q) * r, .13, .13, .13, 1, 0, 1, { smooth: 1 })); }); },
  core(b, c, d) {
    b.us = .5; b.set('stone', c.s); b.loft([[-.4, 2.5], [.22, 2.5], [.36, 2.3], [.5, 2.3], [.62, 1.9]], 12, { flat: 1 }); b.set('gold', c.m); b.loft([[.26, 2.42], [.36, 2.4]], 12); ring(6, (a, i) => { if (d >= 2 && i % 2) return; b.at(C(a) * 3.2, 0, S(a) * 3.2, 0, -a, 0, () => { b.set('stone', c.s); b.box(0, .6, 0, .4, .7, .5, { b: .08, tx: .7 }); b.set('metal', c.r); b.tube([[0, 1.2, 0], [.35, 2.6, 0], [.1, 4.4, 0], [-.7, 5.6, 0]], t => .24 * (1 - t * .6), 7); b.set('gold', c.m); b.loft([[1.2, .32], [1.4, .32]], 9); b.set('crystal', c.g, 1.6); b.at(-.8, 5.7, 0, 0, 0, .9, () => b.loft([[-.2, .1], [.1, .16], [.55, .01]], 6, { flat: 1 })); b.at(.36, .72, 0, 0, -PI / 2, 0, () => emblem(b, c, .3, 1.3)); }); }); if (d === 3) rubble(b, c, 3, .8);
  },
};
export const HEADY = { sentinel: 5.95, guardian: 4.0, bastion: 6.9, generator: 2.6 };
const sg = {}; export function structGeo(kind, team, d) { const k = kind + team + d; if (sg[k]) return sg[k]; const mk = f => { if (!f) return null; const b = new GB(); f(b, TC[team], d); return b.geo(); }; return sg[k] = { body: mk(S3[kind]), head: d < 3 ? mk(S3[kind + 'Head']) : null }; }
export function coreGeo(team) { const c = TC[team], a = new GB(), r1 = new GB(), r2 = new GB(); a.set('crystal', c.g, 2.4); a.us = .6; a.blob(0, 0, 0, 1.45, 1.6, 1.45, 3 + team, .22, 1, { smooth: 0 }); a.set('crystal', 0xfff0c0, 3); for (let i = 0; i < 7; i++) { const t = i * 2.4, q = i / 7 * 2 - 1; a.at(C(t) * 1.1, q * 1.2, S(t) * 1.1, S(t) * 1.2, 0, -C(t) * 1.2, () => a.loft([[-.2, .22], [.7, .01]], 5, { flat: 1 })); } for (const [g, r] of [[r1, 2.35], [r2, 2.75]]) { g.set('gold', c.m, .1); g.tube(Array.from({ length: 41 }, (_, i) => [C(i / 40 * PI * 2) * r, 0, S(i / 40 * PI * 2) * r]), .13, 7); ring(8, q => g.at(C(q) * r, 0, S(q) * r, 0, -q, 0, () => g.box(0, 0, 0, .2, .22, .26, { b: .05 }))); g.set('crystal', c.g, 1.6); ring(8, q => g.blob(C(q) * r, .24, S(q) * r, .08, .08, .08, 1, 0, 1), .39); } return { heart: a.geo(), r1: r1.geo(), r2: r2.geo() }; }
