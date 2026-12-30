// Modelos dos 17 agentes, tropas e civis: proporções, roupa, rosto, penteado, acessórios e arma com pele única.
import { T, L } from './gfx.js';
import { skinFor, summerPalette } from '../data/skins.js';
import { summerOutfit } from './summer.js';
import { CB, rgb, B, PARENT, REST, restOf, mixW, spineW, ring, clamp01, lerp, sst, gs, curve, PI, C, S } from './figure.js';
export { B, PARENT, REST };

// ---------- Armas: origem na empunhadura, cano para −Z ----------
const gun = {
  revolver(b, m, w) { b.set('gold', m); b.box(0, .028, -.03, .014, .026, .055, { b: .006 }); b.at(0, .032, -.03, PI / 2, 0, 0, () => { b.loft([[-.032, .023], [-.028, .026], [.028, .026], [.032, .023]], 10, { warp: t => 1 - .08 * Math.max(0, C(t * 6)) }); }); b.set('metal', 0x8a8078); b.at(0, .042, -.09, -PI / 2, 0, 0, () => { b.loft([[0, .0125], [.15, .0115], [.155, .014], [.17, .014]], 10); }); b.set('gold', m); b.box(0, .024, -.145, .007, .008, .07, { b: .003 }); b.box(0, .06, -.245, .003, .008, .006, { nb: 1 }); b.at(0, .055, .03, -.5, 0, 0, () => b.box(0, .01, 0, .005, .016, .006, { b: .002 })); b.set('wood', w); b.at(0, -.03, .035, -.42, 0, 0, () => b.box(0, 0, 0, .0135, .048, .02, { tx: .85, b: .007 })); b.set('metal', 0x6a625c); b.tube([[0, .002, -.05], [0, -.024, -.04], [0, -.024, -.015], [0, .002, 0]], .003, 4); },
  long(b, o) { const { L: l = .7, m = 0x8a8078, w = 0x7a4a2c, br = 0xd8a04a } = o; b.set('wood', w); b.at(0, -.012, .1, -.16, 0, 0, () => b.box(0, 0, .07, .017, .032, .1, { b: .01, kb: .85 })); b.box(0, -.022, .235, .019, .056, .035, { b: .012 }); b.set('leather', 0x3a2a20); b.box(0, -.022, .272, .018, .055, .008, { b: .004 }); b.set('wood', w); b.at(0, -.04, .02, -.42, 0, 0, () => b.box(0, 0, 0, .0145, .046, .019, { b: .007 })); b.set('metal', m); b.box(0, .02, -.06, .019, .03, .11, { b: .007 }); b.set('wood', w); b.box(0, .01, -.27, .02, .02, .12, { b: .009, tx: .85 }); b.set('metal', m); b.at(0, .03, -.15, -PI / 2, 0, 0, () => b.loft([[0, .014], [l - .05, .012], [l - .045, .017], [l, .017], [l, .009]], 10, { cap: 'bottom' })); b.set('gold', br); for (const z of [-.17, -.37]) b.at(0, .02, z, -PI / 2, 0, 0, () => b.loft([[-.008, .027], [.008, .027]], 10)); b.set('metal', 0x5a5450); b.tube([[0, -.008, -.05], [0, -.032, -.04], [0, -.032, -.01], [0, -.008, 0]], .003, 4); },
};
const PIPE = (b, z0, z1, r, seg = 12, y = 0, x = 0) => b.at(x, y, 0, -PI / 2, 0, 0, () => b.loft([[-z0, r], [-z1, r]], seg));
export const WEAPON = {
  silas(b) { for (const w of [B.wpR, B.wpL]) { b.weight(w, 1); gun.revolver(b, 0xc88a44, 0x4a2a1c); } },
  vera(b) { gun.long(b, { L: .52, m: 0x3f7678, w: 0x8a5434 }); b.set('gold', 0xd8a04a); b.at(0, -.03, -.19, 0, 0, 0, () => { b.weight(B.part, 1); b.set('metal', 0x2f6266); b.at(0, -.035, 0, 0, 0, 0, () => b.loft([[-.07, .012], [-.06, .03], [.02, .032], [.035, .02]], 12)); b.set('gold', 0xd8a04a); b.at(0, -.05, 0, 0, 0, 0, () => b.loft([[-.006, .034], [.006, .034]], 12)); }); b.weight(B.wpR, 1); b.tube([[.02, .03, .02], [.05, .06, -.05], [.04, .04, -.16], [.012, .01, -.2]], .006, 5); b.at(.026, .045, -.07, 0, 0, -PI / 2, () => { b.loft([[0, .02], [.008, .02]], 12); b.set('plain', 0xfff0cc, .4); b.loft([[.008, .016], [.01, .016]], 12); }); b.set('metal', 0x5a5450); PIPE(b, -.1, .04, .011, 8, .075); },
  atlas(b) { gun.long(b, { L: .5, m: 0x7a7f86, w: 0x5a3a2a }); b.set('metal', 0x7a7f86); PIPE(b, -.64, -.15, .02, 10, .032); PIPE(b, -.58, -.15, .016, 10, -.004); b.weight(B.part, 1).set('wood', 0x6a4028); PIPE(b, -.46, -.26, .032, 12, -.004); b.set('gold', 0xd8a04a); for (const z of [-.27, -.45]) PIPE(b, z - .008, z + .008, .034, 12, -.004); b.weight(B.wpR, 1); b.set('metal', 0xa85a38); b.box(0, .04, -.03, .032, .03, .08, { b: .01 }); },
  luna(b) { b.set('metal', 0x4a4a62); b.box(0, .034, -.07, .0125, .02, .1, { b: .006 }); PIPE(b, -.36, -.16, .018, 10, .036); b.set('crystal', 0xb58af0, .8); PIPE(b, -.24, -.225, .0195, 10, .036); PIPE(b, -.3, -.29, .0195, 10, .036); b.set('leather', 0x2a2038); b.at(0, -.026, .02, -.28, 0, 0, () => b.box(0, 0, 0, .0125, .046, .018, { b: .006 })); b.set('metal', 0x9fa8c0); b.box(0, .056, .01, .006, .006, .02, { b: .002 }); b.weight(B.wpL, 1); b.set('leather', 0x2a2038); b.box(0, 0, 0, .011, .014, .05, { b: .005 }); b.set('gold', 0x9fa8c0); b.box(0, 0, -.055, .03, .008, .007, { b: .003 }); b.set('crystal', 0xc8b0ff, .35); b.at(0, 0, -.06, -PI / 2, 0, 0, () => b.loft([[0, .005, .016], [.16, .0045, .014], [.24, .0008, .001]], 6, { flat: 1 })); },
  elias(b) { gun.long(b, { L: .5, m: 0x9a8a70, w: 0x6a4a34 }); b.weight(B.part, 1).set('crystal', 0x8ff0b0, .75); b.at(0, .075, -.08, -PI / 2, 0, 0, () => { b.loft([[-.07, .021], [.07, .021]], 12); b.set('gold', 0xd8b060); b.loft([[-.082, .024], [-.066, .024]], 12); b.loft([[.066, .024], [.082, .024], [.1, .01]], 12); }); b.weight(B.wpR, 1); b.set('gold', 0xd8b060); b.tube([[0, .075, -.18], [0, .07, -.24], [0, .03, -.26]], .007, 5); PIPE(b, -.68, -.62, .02, 10, .03); },
  rose(b) { gun.long(b, { L: .98, m: 0x5a5650, w: 0x7a4430, br: 0xb08a50 }); b.set('metal', 0x3a3634); PIPE(b, -.22, .05, .017, 12, .088); PIPE(b, -.26, -.2, .026, 12, .088); PIPE(b, .03, .075, .023, 12, .088); b.set('crystal', 0xffb060, .5); PIPE(b, -.262, -.258, .023, 12, .088); b.set('gold', 0xb08a50); for (const z of [-.14, -.01]) b.box(0, .062, z, .006, .014, .01, { b: .003 }); b.weight(B.part, 1).set('metal', 0x9a9288); b.at(.02, .034, .02, 0, 0, -PI / 2 - .3, () => { b.loft([[0, .006], [.045, .006]], 6); b.blob(0, .052, 0, .011, .011, .011, 1, 0, 1, { smooth: 1 }); }); b.weight(B.wpR, 1); b.set('metal', 0x5a5650); for (const s of [-1, 1]) b.tube([[0, .012, -.62], [s * .03, .004, -.45]], .005, 5); b.set('fur', 0xe8dcc0); b.at(.02, -.02, -.36, .2, 0, .3, () => b.box(0, -.04, 0, .004, .045, .014, { b: .002 })); b.set('fur', 0x8c2f1c); b.at(.022, -.02, -.34, .4, 0, .5, () => b.box(0, -.035, 0, .004, .04, .012, { b: .002 })); },
  brutus(b) { b.set('metal', 0x5a5e64); b.at(0, .06, 0, -PI / 2, 0, 0, () => b.loft([[-.3, .02], [-.28, .075], [-.2, .098], [.12, .098], [.2, .085], [.5, .08], [.52, .105], [.6, .108], [.6, .078]], 18, { cap: 'bottom' })); b.set('plain', 0x1c1412); b.at(0, .06, 0, -PI / 2, 0, 0, () => b.loft([[.601, .08], [.5, .06], [.49, .002]], 14, { cap: false, ds: true })); b.set('gold', 0xc88a44); for (const z of [.14, -.08, -.3]) PIPE(b, z - .014, z + .014, .102 - (z < -.2 ? .012 : 0), 18, .06); b.set('wood', 0x5a3424); b.at(0, -.07, .02, -.3, 0, 0, () => b.box(0, 0, 0, .018, .055, .024, { b: .008 })); b.box(0, -.06, -.26, .018, .05, .022, { b: .008 }); b.weight(B.part, 1).set('metal', 0xb0482a); b.at(0, .06, .1, 0, 0, 0, () => b.blob(.1, .02, 0, .05, .06, .07, 1, 0, 1, { smooth: .9 })); b.weight(B.wpR, 1).set('plain', 0xffa040, .8); b.at(0, .165, .14, 0, 0, 0, () => b.loft([[0, .008], [.05, .012], [.07, .002]], 6)); b.set('leather', 0x8a4a2c); b.box(0, .162, -.05, .012, .008, .13, { b: .004 }); },
  nyx(b) { b.set('gold', 0x9a8a4a); b.box(0, .02, -.05, .026, .032, .1, { b: .01 }); b.at(0, .03, -.14, -PI / 2, 0, 0, () => b.loft([[0, .03], [.04, .024], [.26, .02], [.3, .045], [.36, .055], [.37, .05], [.3, .02]], 14, { cap: false, ds: 1 })); b.set('leather', 0x2a3020); b.at(0, -.04, .025, -.35, 0, 0, () => b.box(0, 0, 0, .0145, .048, .019, { b: .007 })); b.box(0, -.03, -.22, .014, .04, .018, { b: .006 }); b.weight(B.part, 1); for (const s of [-1, 1]) { b.set('crystal', s > 0 ? 0xa8f060 : 0xc080f0, .85); b.at(s * .048, .05, -.06, 0, 0, 0, () => { b.loft([[-.05, .02], [-.02, .03], [.03, .028], [.045, .012]], 12); b.set('gold', 0x9a8a4a); b.loft([[.045, .014], [.065, .014]], 10); }); } b.weight(B.wpR, 1); b.set('leather', 0x3a3a28); b.tube([[0, .02, .06], [.03, -.06, .16], [.1, -.16, .24]], .012, 6); },
  dante(b) { b.set('metal', 0x6a6a70); for (const s of [-1, 1]) b.at(s * .015, .034, -.04, -PI / 2, 0, 0, () => b.loft([[0, .0185], [.3, .0175], [.3, .0125]], 12, { cap: 'bottom' })); b.box(0, .024, -.02, .03, .03, .05, { b: .01 }); b.set('wood', 0x5a2a1c); b.at(0, -.022, .05, -.7, 0, 0, () => b.box(0, 0, 0, .017, .058, .024, { b: .009 })); b.weight(B.part, 1); b.box(0, .008, -.17, .028, .016, .07, { b: .008 }); b.weight(B.wpR, 1).set('gold', 0xb02a34); b.box(0, .034, -.3, .034, .021, .01, { b: .005 }); for (const s of [-1, 1]) b.at(s * .012, .06, .028, -.5, 0, 0, () => b.box(0, .008, 0, .004, .014, .005, { nb: 1 })); b.set('metal', 0x8a8a90); for (let i = 0; i < 5; i++) b.at(0, -.08 - i * .022, .1 + i * .006, 0, i % 2 ? 1.57 : 0, 0, () => b.tube([0, 1, 2, 3, 4, 5, 6].map(k => [C(k * 1.047) * .009, S(k * 1.047) * .014, 0]), .003, 4)); },
  aurora(b) { b.set('wood', 0xd8c090); b.at(0, 0, 0, -PI / 2, 0, 0, () => { b.loft([[-.62, .008], [-.6, .016], [.62, .014]], 9); b.set('gold', 0xf0c050); for (const y of [-.6, -.1, .1, .55]) b.loft([[y - .012, .02], [y + .012, .02]], 9); }); b.at(0, 0, -.78, 0, 0, 0, () => { b.set('gold', 0xf0c050, .1); b.tube(Array.from({ length: 21 }, (_, i) => [C(i / 20 * 5.2 - 1.03) * .13, S(i / 20 * 5.2 - 1.03) * .13, 0]), t => .013 * S(PI * t) + .004, 7); ring(8, a => b.at(C(a) * .17, S(a) * .17, 0, 0, 0, a - PI / 2, () => b.loft([[-.02, .008], [.04, .001]], 5))); b.weight(B.part, 1); b.set('crystal', 0xffe090, 1); b.blob(0, 0, 0, .055, .055, .055, 1, .02, 1, { smooth: .5 }); b.weight(B.wpR, 1); }); },
  crow(b) { gun.long(b, { L: .4, m: 0x3a3c44, w: 0x2a2624, br: 0x8a7a4a }); b.set('metal', 0x2a2c34); PIPE(b, -.72, -.5, .024, 12, .03); b.set('gold', 0x8a7a4a); PIPE(b, -.53, -.505, .026, 12, .03); PIPE(b, -.71, -.69, .026, 12, .03); b.weight(B.part, 1).set('metal', 0x3a3c44); b.at(0, -.06, -.09, .2, 0, 0, () => b.box(0, 0, 0, .012, .055, .024, { b: .006 })); b.weight(B.wpR, 1); b.set('metal', 0x3a3c44); PIPE(b, -.12, .02, .013, 10, .078); b.set('fur', 0x14141a); for (let i = 0; i < 3; i++) b.at(-.02, -.01, -.3 - i * .03, .3, 0, -.3 - i * .15, () => b.box(0, -.045, 0, .003, .045, .012, { b: .002 })); },
  kai(b) { for (const [w, s] of [[B.wpR, 1], [B.wpL, -1]]) { b.weight(w, 1); b.set('leather', 0x7a4a2c); b.box(0, 0, 0, .013, .016, .055, { b: .006 }); b.set('gold', 0xd0a35c); b.box(0, 0, -.06, .016, .02, .008, { b: .004 }); b.set('metal', 0xc8d4d8); const n = 9; let pv = null; for (let i = 0; i <= n; i++) { const t = i / n, a = -1.0 + t * 2.0, R = .24, z = -.07 - R * (S(a) + .84) * .78, y = R * (C(a) - .54) * .75, w2 = .034 * S(PI * Math.min(1, t * .9 + .1)) + .002; const row = [b.v(0, y + w2, z, .3, 1, 0, t, 0, 1.4), b.v(.004, y, z, 1, 0, 0, t, .1, .85), b.v(0, y - w2 * .8, z, .3, -1, 0, t, .2, .7), b.v(-.004, y, z, -1, 0, 0, t, .1, .85)]; if (pv) for (let k = 0; k < 4; k++) b.quad(pv[k], row[k], row[(k + 1) % 4], pv[(k + 1) % 4]); pv = row; } void s; b.set('crystal', 0x7fe0e0, .7); b.blob(0, .02, -.13, .008, .012, .02, 1, 0, 1); } },
  magnus(b) { b.set('wood', 0x5a3424); b.at(0, 0, 0, -PI / 2, 0, 0, () => { b.loft([[-.3, .014], [-.28, .022], [.75, .019]], 9); b.set('leather', 0x8a5030); for (const y of [-.12, .02, .16]) b.loft([[y, .025], [y + .08, .025]], 9); b.set('gold', 0xc88a44); b.loft([[.55, .03], [.6, .034], [.66, .03]], 10); }); b.at(0, 0, -.76, 0, 0, 0, () => { b.set('metal', 0x8a8078); b.box(0, 0, 0, .1, .19, .095, { b: .03 }); b.set('metal', 0x5a5450); for (const s of [-1, 1]) b.box(0, s * .2, 0, .115, .035, .11, { b: .014 }); b.set('gold', 0xc88a44); for (const s of [-1, 1]) b.at(s * .1, 0, 0, 0, 0, -s * PI / 2, () => b.loft([[0, .055], [.02, .055], [.024, .04]], 12)); b.weight(B.part, 1); b.set('plain', 0xff8a3a, 1.2); for (const s of [-1, 1]) b.box(s * .115, 0, 0, .012, .03, .03, { b: .008 }); b.box(0, .1, 0, .103, .012, .098, { nb: 1 }); b.box(0, -.1, 0, .103, .012, .098, { nb: 1 }); b.weight(B.wpR, 1); b.set('metal', 0xa85a38); b.tube([[0, .16, .1], [0, .1, .16], [0, .02, .14]], .018, 7); }); },
  iris(b) { const card = (x, y, z, rx, ry, rz, k = 1, g = .5) => b.at(x, y, z, rx, ry, rz, () => { b.set('plain', 0xfff0d8); b.box(0, 0, 0, .032 * k, .05 * k, .0015, { b: .0008 }); b.set('gold', 0xd8b04c, g); b.box(0, 0, -.0018, .024 * k, .042 * k, .0006, { nb: 1 }); b.set('crystal', 0xc080ff, 1.2); b.at(0, 0, -.003, PI / 2, 0, 0, () => b.loft([[-.001, .012 * k], [.001, .012 * k]], 5)); }); for (let i = 0; i < 3; i++) card(-.03 + i * .03, .045 + (i === 1 ? .012 : 0), -.05, -.3, 0, .35 - i * .35); b.weight(B.part, 1); for (let i = 0; i < 5; i++) { const a = -1.2 + i * .6; card(S(a) * .22, .1 + C(a) * .16, -.18, -.1, -a * .4, -a * .6, 1.25, .6); } b.weight(B.wpL, 1); for (let i = 0; i < 4; i++) b.at(0, -.01 + i * .005, -.02, 0, .1 * i, 0, () => { b.set('plain', i % 2 ? 0xfff0d8 : 0x4b1f52); b.box(0, 0, 0, .032, .0022, .048, { b: .001 }); }); b.weight(B.wpR, 1); },
  rex(b) { b.set('metal', 0x5a6064); b.box(0, .03, -.04, .034, .045, .15, { b: .012 }); b.set('wood', 0x7a4a2c); b.box(0, 0, .19, .022, .05, .07, { b: .014 }); b.at(0, -.05, .03, -.35, 0, 0, () => b.box(0, 0, 0, .0155, .05, .02, { b: .007 })); b.weight(B.part, 1).set('metal', 0x7a7f86); b.at(0, .04, 0, 0, 0, 0, () => ring(5, a => PIPE(b, -.7, -.19, .0105, 8, S(a) * .026, C(a) * .026))); b.set('gold', 0xb08a50); PIPE(b, -.28, -.26, .042, 14, .04); PIPE(b, -.52, -.5, .042, 14, .04); PIPE(b, -.69, -.665, .042, 14, .04); b.weight(B.wpR, 1).set('metal', 0x5a6064); PIPE(b, -.22, -.18, .046, 14, .04); b.set('metal', 0x556048); b.box(-.075, -.03, -.05, .04, .055, .07, { b: .012 }); b.set('gold', 0xe0b050); for (let i = 0; i < 5; i++) b.at(-.05 + i * .008, .035 + S(i * .6) * .012, -.05, 0, 0, 0, () => PIPE(b, -.03, .03, .0055, 6)); b.set('leather', 0x3a2a20); b.tube([[0, .075, .06], [0, .12, .02], [0, .12, -.08], [0, .075, -.12]], .011, 6); b.set('metal', 0x5a6064); for (const s of [-1, 1]) b.tube([[0, .01, -.45], [s * .03, -.01, -.3]], .007, 5); },
  // Bitola 12: escopeta de alavanca de metal escuro, detalhes em prata e núcleo violeta. A mão esquerda (wpL) carrega os óculos.
  kdoze(b, skin) {
    const beach = skin === 'summer', trim = beach ? summerPalette.silver : 0xbab4c4;
    const grip = beach ? summerPalette.ink : 0x241a2e, lens = beach ? summerPalette.lilac : 0xa56cf0;
    b.set('leather', grip); b.at(0, -.012, .1, -.2, 0, 0, () => b.box(0, 0, .06, .016, .03, .09, { b: .01, kb: .8 })); b.set('metal', trim); b.box(0, -.024, .205, .0175, .05, .012, { b: .005 }); b.set('leather', grip); b.at(0, -.04, .02, -.42, 0, 0, () => b.box(0, 0, 0, .0145, .042, .018, { b: .007 }));
    b.set('metal', beach ? summerPalette.plum : 0x3a3346); b.box(0, .022, -.06, .021, .036, .1, { b: .008 }); b.at(0, .042, -.15, -PI / 2, 0, 0, () => b.loft([[0, .024], [.44, .021], [.45, .026], [.49, .026], [.49, .017], [.4, .015]], 8, { flat: 1, cap: false, ds: 1 })); PIPE(b, -.56, -.15, .0165, 10, .004);
    b.set('metal', trim); for (const z of [-.2, -.38, -.54]) b.box(0, .026, z, .026, .04, .008, { b: .003 }); b.box(0, .075, -.61, .003, .01, .008, { nb: 1 }); for (const s of [-1, 1]) { b.at(s * .0225, .024, -.06, 0, 0, 0, () => { b.box(0, 0, 0, .0016, .024, .07, { nb: 1 }); b.set('crystal', beach ? summerPalette.lilac : 0xbc78ff, .85); b.box(s * .001, 0, .0, .0022, .009, .055, { nb: 1 }); b.set('metal', trim); }); }
    b.set('crystal', beach ? summerPalette.lilac : 0xa050ff, 1); b.at(0, .072, -.07, 0, 0, 0, () => b.loft([[-.004, .011, .03], [.012, .009, .024], [.02, .002, .006]], 6, { flat: 1 })); for (const z of [-.26, -.32]) PIPE(b, z - .008, z + .008, .0255, 8, .042); b.set('leather', beach ? summerPalette.violet : 0x3b2352); b.box(0, .0, -.31, .023, .02, .07, { b: .008 });
    b.weight(B.part, 1).set('metal', trim); b.tube([[0, -.012, -.05], [0, -.05, -.055], [0, -.085, -.02], [0, -.09, .035], [0, -.05, .06], [0, -.02, .045]], .0052, 6);
    // As lentes acompanham a mesma animação de tirar os óculos nos dois figurinos.
    const frame = beach ? trim : 0xd8d2e2;
    b.weight(B.wpL, 1);
    for (const s of [-1, 1]) {
      const X = s * .036, r = beach ? .032 : .0275;
      b.set('metal', frame);
      b.at(X, 0, 0, PI / 2, 0, 0, () => b.loft([[-.0028, r + .0022], [.0028, r + .0022], [.0028, r - .0012], [-.0028, r - .0012], [-.0028, r + .0022]], 20, { cap: false }));
      b.set('crystal', lens, beach ? .07 : .3);
      const n = beach ? 16 : 8, c = b.v(X, beach ? 0 : -r * .1, 0, 0, 0, -1, 0, 0, beach ? .45 : .8);
      let q = -1;
      for (let i = 0; i <= n; i++) {
        const a = beach ? PI * 2 * i / n : PI + .1 + (PI - .2) * i / n;
        const v = b.v(X + C(a) * r, S(a) * r, 0, 0, 0, -1, 0, 0, beach ? .72 - .65 * S(a) : 1.15);
        if (q >= 0) { b.tri(c, v, q); b.tri(c, q, v); }
        q = v;
      }
      if (beach && !b.lo) {
        b.set('plain', summerPalette.pearl, .4);
        for (const x of [.004, .012]) b.tube([[X + x, .021, -.002], [X + x + .011, .005, -.002]], .0015, 5);
      }
      b.set('metal', frame);
      b.tube([[s * .064, .004, 0], [s * .084, .008, .03], [s * .09, .008, .1], [s * .088, -.008, .122]], .0022, 5);
    }
    b.set('metal', frame);
    b.tube([[-.0095, .006, 0], [0, .012, -.004], [.0095, .006, 0]], .0024, 5);
  },
  otto(b) { gun.revolver(b, 0xd6a94a, 0x4a2a3a); b.weight(B.part, 1); const gear = (x, y, z, r, n, c) => b.at(x, y, z, 0, 0, -PI / 2, () => { b.set('gold', c); b.loft([[-.004, r], [.004, r]], 14); ring(n, a => b.box(C(a) * r, 0, S(a) * r, .006, .004, .006, { nb: 1 })); b.set('metal', 0x5a4a3a); b.loft([[-.006, r * .4], [.006, r * .4]], 8); }); gear(.022, .035, -.03, .03, 10, 0xe8c060); b.weight(B.wpR, 1); gear(-.022, .05, -.06, .022, 8, 0xb0753a); gear(.02, .046, -.1, .016, 7, 0xb0753a); b.set('crystal', 0x80e0ff, .9); PIPE(b, -.27, -.255, .02, 10, .042); },
};
WEAPON.melee = b => { b.set('wood', 0x5a3424); b.at(0, 0, 0, -PI / 2, 0, 0, () => b.loft([[-.14, .016], [.5, .014]], 7)); b.set('metal', 0x9a9a98); b.box(0, .03, -.47, .014, .1, .055, { b: .008, tx: .6 }); };
WEAPON.ranged = b => gun.long(b, { L: .5, m: 0x6a6460, w: 0x6a4028 });
WEAPON.support = b => { gun.long(b, { L: .3, m: 0x6a6460, w: 0x6a4028 }); b.set('crystal', 0x8ff0b0, .8); b.blob(0, .04, -.5, .035, .035, .05, 1, .02, 1); };
WEAPON.none = () => {};

// ---------- Personagens ----------
// Pesos do cabelo comprido: solta da cabeça e passa para os ossos de balanço
const LW = (t, p) => { const a = sst(.1, -.04, p[1]), c = sst(-.04, -.24, p[1]); return [B.head, 1 - a, B.ac1, a * (1 - c), B.ac2, a * c]; };
// Mechas que caem à frente acompanham peito e cabeça
const FW = (t, p) => { const a = sst(.02, -.16, p[1]); return [B.head, 1 - a * .6, B.chest, a * .6]; };
const V0 = g => y => [-PI / 2 + g(y), PI * 1.5 - g(y)];
function classicOutfit(b, k) {
    const V = 0x7928ca, Li = 0xbc78ff, O = 0x1b1622, X = b.D.sx;
    // Meias assimétricas com debrum violeta e presilha na liga do coldre
    for (const s of [1, -1]) {
      const h = s > 0 ? .67 : .73;
      // Mesma divisão angular das ligas para evitar interseções na versão leve.
      b.weight(s > 0 ? B.thR : B.thL, 1).set('skin', k.skin);
      b.surf(16, 3, (u, v) => b.lp(s, u * PI * 2, lerp(h, .816, v)), { closed: true, flip: s > 0 });
      b.leg(s, 'leather', O, { y0: .812, y1: .965, nopelvis: 1 })
        .leg(s, 'cloth', 0x2a2038, { y1: h, nopelvis: 1 })
        .legBand(s, h, .034, 'leather', O, .005)
        .legBand(s, h + .01, .006, 'cloth', V, .01);
    }
    b.weight(B.thR, 1).set('leather', O);
    b.surf(2, 4, (u, v) => b.lp(1, -1.18 + (u - .5) * .22, .668 + v * .146, .01), { ds: true });
    b.set('metal', k.metal).at(...b.lp(1, -1.18, .74, .013), 0, -.39, PI / 4, () => {
      b.box(0, 0, 0, .013, .013, .003, { nb: 1 });
      b.set('crystal', Li, .65).box(0, 0, -.004, .007, .007, .002, { nb: 1 });
    });
    for (const s of [1, -1]) { b.boot(s, O, { h: s > 0 ? .5 : .57, heel: .055, strap: k.metal, fl: .05, sole: 0x0e0a12 }); for (let i = 0; i < (s > 0 ? 4 : 5); i++) b.legBand(s, .15 + i * .078, .017, 'leather', s > 0 ? 0x3b2352 : V, .011).weight(s > 0 ? B.shR : B.shL, 1).set('metal', k.metal).at(...b.lp(s, s > 0 ? -.4 : -PI / 2 + .35, .15 + i * .078, .016), 0, s > 0 ? 0 : -.3, 0, () => { b.box(0, 0, 0, .0135, .012, .003, { b: .003 }); b.set('leather', O).box(0, 0, -.003, .007, .006, .0025, { nb: 1 }); }); }
    b.weight(B.shR, .7, B.thR, .3); { const q = b.lp(1, -PI / 2, .5, .014); b.set('metal', 0x3a3346); b.at(q[0], q[1], q[2], -PI / 2, 0, 0, () => b.loft([[-.012, .05, .058], [.006, .046, .054], [.02, .026, .03], [.026, .004]], 7, { flat: 1 })); b.set('metal', k.metal); for (const [x, y] of [[0, .012], [-.022, -.016], [.022, -.016]]) b.at(q[0] + x, q[1] + y, q[2] - .012, -PI / 2, 0, 0, () => b.loft([[0, .0095], [.042, .001]], 6)); }
    if (!b.lo) { b.set('metal', 0x7a62a0); for (let j = 0; j < 3; j++) for (const d of [1, -1]) { b.weight(B.thR, 1); b.tube(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * PI * 2; return b.lp(1, a, .55 + j * .049 + d * .0245 * S(a * 2), .0015); }), .0017, 3); } }
    // Short preto, cintos assimétricos com prata e corrente
    b.torso('leather', O, { e: .008, y0: .85, y1: 1.07 }); for (const s of [1, -1]) { b.set('leather', O); b.surf(18, 4, (u, v) => { const y = .804 + v * .096, p = b.lp(s, u * PI * 2, y, .009 + (1 - v) * .004); return [...p, v < .2 ? .75 : 1, mixW(s > 0 ? B.thR : B.thL, B.hips, (y - .82) / .2)]; }, { closed: true, flip: s > 0, ds: true }); }
    b.belt(O, k.metal, { y: 1.045, e: .012, h: .016 }).belt(0x3b2352, 0, { y: .985, e: .016, tilt: .024, h: .015 }); b.weight(B.hips, 1).set('metal', k.metal); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, p = b.tp(a, .985 + .024 * C(a), .022); b.box(...p, .0055, .0055, .0055, { b: .002 }); } b.tube(Array.from({ length: 12 }, (_, i) => { const t = i / 11, a = lerp(-PI + .5, -PI / 2 - .1, t), p = b.tp(a, 1.03 - S(t * PI) * .1, .022); return p; }), .0035, 5); if (!b.lo) for (const [d, a0, a1] of [[.15, -PI + .25, -PI / 2 + .1], [.085, -PI / 2 + .35, -.35]]) for (let i = 0; i < 15; i++) { const q = i / 14, a = lerp(a0, a1, q), c = b.tp(a, Math.max(.86, 1.02 - S(q * PI) * d), .03); b.at(c[0], 1.02 - S(q * PI) * d, c[2], 0, -a, i % 2 ? .9 : 0, () => b.box(0, 0, 0, .0028, .0068, .0045, { b: .0015 })); } b.holster(1, O, null);
    // Cauda da saia: dois painéis longos e assimétricos, violeta por fora, couro por dentro e barra em pontas
    for (const [a0, a1, y0, n] of [[.28, 1.5, .3, 5], [1.62, 2.72, .5, 4]]) { const F = e => (u, v) => { const t = lerp(a0, a1, u), z = Math.abs(((u * n) % 1) - .5) * 2, y = lerp(1.015, y0 + z * .11 + .06 * S(u * 7), v), p = b.tp(t, Math.max(.9, y), .02 + e), f = 1 + .75 * v * v + .07 * S(u * 11) * v; return [p[0] * f, y, p[2] * f + .02 * v, .82 + .3 * Math.abs(S(u * 11)), v < .1 ? [B.hips, 1] : v < .55 ? [18, 1] : [18, 1 - (v - .55) * 1.8, 19, (v - .55) * 1.8]]; }; b.set('leather', 0x2a1644); b.surf(b.lo ? 10 : 20, 8, F(.004), { flip: true }); b.set('cloth', V); b.surf(b.lo ? 10 : 20, 8, F(0), { flip: false }); if (!b.lo) { b.set('metal', k.metal); b.surf(40, 1, (u, v) => { const p = F(.007)(u, .955 + v * .045); return p; }, { ds: true }); } }
    // Faixas de tecido violeta (ossos do tecido)
    for (const [a, w, y0, c, bk] of [[.12, .15, .5, V, 20], [PI - .2, .15, .56, 0x5a2090, 21]]) { b.set('cloth', c); b.surf(6, 8, (u, v) => { const t = a + (u - .5) * w * 2.2, y = lerp(1.01, y0, v) + .02 * S(u * PI) * v, p = b.tp(t, Math.max(.9, y), .016), f = 1 + .55 * v * v + .05 * S(u * 9 + v * 3) * v; return [p[0] * f, y, p[2] * f, .9 + .2 * S(u * 9 + v * 3), v < .1 ? [B.hips, 1] : bk === 18 ? v < .55 ? [18, 1] : [18, 1 - (v - .55) * 1.8, 19, (v - .55) * 1.8] : [bk, Math.min(1, v * 2), B.hips, 1 - Math.min(1, v * 2)]]; }, { ds: true, flip: false }); }
    // Corpete coração. O mesmo contorno guia o cetim, o viés de couro e a borda de prata.
    const front = -PI / 2, back = PI / 2;
    const segments = b.lo ? 24 : 48;
    const neckline = curve([[0, 1.307], [.24, 1.356], [.54, 1.383], [.83, 1.367],
      [1.42, 1.316], [1.94, 1.303], [2.38, 1.231], [PI, 1.154]]);
    const contour = (lay, color, e, rows, height) => {
      b.set(lay, color);
      b.surf(segments, rows, (u, v) => {
        const a = (u * 2 - 1) * PI, top = neckline(Math.abs(a))[1], y = height(top, v);
        const shade = lay === 'skin' ? 1 - .14 * sst(1.47, 1.535, y) : .87 + .13 * v;
        return [...b.tp(front + a, y, e), shade, spineW(y)];
      }, { raw: 1, flip: true, closed: true });
    };
    // A pele e o viés compartilham a borda do decote nos dois níveis de detalhe.
    const shoulders = [1.415, 1.443, 1.468, 1.503, 1.535];
    const rows = b.lo ? 4 : 7;
    contour('skin', k.skin, 0, rows + shoulders.length - 1, (top, v) => {
      const i = Math.round(v * (rows + shoulders.length - 1));
      return i < rows ? lerp(top, shoulders[0], i / rows) : shoulders[i - rows];
    });
    // Mais anéis de vértices na curva superior do corpete.
    contour('cloth', 0x58208c, .006, b.lo ? 7 : 14, (top, v) => lerp(1.035, top, v * (1.5 - .5 * v)));
    contour('leather', O, .008, 2, (top, v) => top - .021 + .021 * v);
    const trim = .01;
    contour('metal', k.metal, trim, 1, (top, v) => top - .006 + .006 * v);
    b.surf(segments, 1, (u, v) => {
      const a = (u * 2 - 1) * PI, y = neckline(Math.abs(a))[1];
      return [...b.tp(front + a, y, trim * (1 - v)), .9, spineW(y)];
    }, { raw: 1, flip: true, closed: true });
    b.torso('leather', O, { e: .013, y0: 1.04, y1: 1.145, g: V0(() => .54), ds: true });
    for (const s of [1, -1]) {
      const f = a => front + s * a, r = a => back + s * a;
      b.line([[f(.54), 1.052], [f(.51), 1.15], [f(.67), 1.25], [f(.95), 1.35]], .01, 'metal', k.metal, { e: .016 });
      b.line([[f(.23), 1.052], [f(.21), 1.15], [f(.33), 1.242], [f(.61), 1.278]], .007, 'cloth', V, { e: .013 });
      // Alças até a gargantilha, contornando o portal nas costas
      for (const strap of [
        [[f(.64), 1.373], [f(.5), 1.422], [f(.39), 1.47], [f(.79), 1.532]],
        [[r(.95), 1.277], [r(.75), 1.35], [r(.51), 1.422], [r(.57), 1.468], [r(.83), 1.531]],
      ]) {
        b.line(strap, .019, 'leather', O, { e: b.lo ? .008 : .006, n: b.lo ? 14 : 22 });
        if (!b.lo) b.line(strap, .005, 'cloth', V, { e: .01, n: 22 });
      }
      b.stud(f(.64), 1.373, .009, k.metal, { e: .017 });
      b.stud(r(.95), 1.277, .009, k.metal, { e: .017 });
      b.line([[r(.2), 1.055], [r(.31), 1.131], [r(.68), 1.195]], .009, 'metal', k.metal, { e: .016 });
    }
    // Laço cruzado na cintura
    for (let i = 0; i < 4; i++) {
      const y = 1.065 + i * .038;
      for (const s of [1, -1]) {
        b.line([[front + s * .21, y], [front - s * .21, y + .038]], .006, 'leather', O, { e: .015 });
        b.stud(front + s * .21, y, .005, k.metal, { e: .018 });
      }
    }
    // Broche do portal no centro do decote
    { const q = b.tp(-PI / 2, 1.302, .017); b.weight(B.chest, 1).set('metal', k.metal); b.tube(Array.from({ length: 17 }, (_, i) => [q[0] + C(i / 8 * PI) * .02, q[1] + S(i / 8 * PI) * .02, q[2] - .004]), .0036, 6); for (let i = 0; i < 4; i++) b.at(q[0] + C(i * PI / 2 + PI / 4) * .025, q[1] + S(i * PI / 2 + PI / 4) * .025, q[2] - .004, 0, 0, i * PI / 2 - PI / 4, () => b.box(0, 0, 0, .003, .0075, .0025, { nb: 1 })); b.set('crystal', Li, 1.1); b.at(q[0], q[1], q[2] - .003, -PI / 2, 0, 0, () => b.loft([[-.004, .0095], [.004, .0085], [.0095, .002]], 6, { flat: 1 })); }
    // Luvas longas com punhos de couro e acabamento em prata
    for (const s of [1, -1]) {
      const h = s > 0 ? 1.245 : 1.31;
      b.arm(s, 'skin', k.skin, { y0: h - .022 })
        .arm(s, 'leather', 0x271537, { e: .005, y1: h })
        .armBand(s, h, .036, 'leather', O, .009)
        .armBand(s, h - .009, .006, 'metal', k.metal, .014)
        .armBand(s, h + .01, .009, 'cloth', V, .014)
        .hand(s, O, { lay: 'leather', cuff: O, cl: .035 });
    }
    // Ombreira de espinhos no braço esquerdo, bracelete com pontas e o anel do portal nas costas
    b.pauldron(-1, 'leather', 0x241630, { k: 1.12, n: 2, trim: 0xbab4c4, riv: 0xe0dcec, rot: -.42 }); b.weight(B.uaL, .75, B.chest, .25).set('metal', 0xd8d2e2); for (const [a, l, r] of [[.1, .075, 0], [.62, .095, -.5], [.62, .095, .5], [1.05, .07, -.2], [1.05, .07, .55]]) b.at(-(X + .012), 1.425, .005, 0, 0, a, () => b.at(0, .055, r * .11, r * .7, 0, 0, () => b.loft([[-.01, .0125], [l * .5, .0075], [l, .0008]], 7)));
    b.armBand(-1, .955, .062, 'leather', O, .007).armBand(-1, .955, .012, 'crystal', Li, .012, { glow: .7 }); b.weight(B.faL, 1).set('metal', 0xd8d2e2); for (let i = 0; i < 6; i++) for (const y of [.935, .975]) { const a = i / 6 * PI * 2 + (y > .95 ? .5 : 0), q = b.ap(-1, a, y, .008); b.at(q[0], q[1], q[2], 0, a, PI / 2, () => b.loft([[-.004, .0065], [.024, .0006]], 5)); }
    // Tatuagem luminosa do portal, com contorno escuro para contrastar com a pele
    const portal = (x, y, e) => [...b.tp(back + x / .14, y, e), 1, spineW(y)];
    for (const [width, e, glow] of [[.015, .004, 0], [.007, .006, .85]]) {
      b.set(glow ? 'crystal' : 'plain', glow ? Li : k.cloth, glow);
      for (const [a0, a1, radius] of [[.35, 2.75, .062], [3.45, 5.9, .062], [1.6, 4.2, .041], [4.7, 7, .041]]) {
        b.surf(18, 1, (u, v) => {
          const a = lerp(a0, a1, u), q = radius + (v - .5) * width;
          return portal(C(a) * q, 1.286 + S(a) * q, e);
        }, { ds: true });
      }
      b.surf(10, 1, (u, v) => {
        const q = (u - .5) * .18;
        return portal(q * .5 + (v - .5) * width, 1.286 + q, e);
      }, { ds: true });
    }
    // Bordado luminoso na meia esquerda
    if (!b.lo) {
      b.weight(B.thL, 1).set('crystal', Li, .55);
      for (let i = 0; i < 4; i++) for (const d of [-1, 1]) {
        b.surf(10, 1, (u, v) => b.lp(-1, front - .15 + d * u * (.62 - i * .1), .678 - i * .022 + u * .03 + v * .003, .0046), { ds: true });
      }
    }
    // Sobressaia acetinada, só do lado esquerdo, com pregas e barra de prata
    { const P = e => (u, v) => { const t = lerp(2.55, PI * 1.5 - .54, u), hem = lerp(.45, .84, u ** .8) + .016 * Math.abs(((u * 7) % 1) - .5), y = lerp(1.02, hem, v), p = b.tp(t, Math.max(.9, y), .02 + e), f = 1 + .42 * v * (1.1 - v * .3) + .05 * S(u * 44) * v, lw = sst(.1, .55, v); return [p[0] * f - .012 * v, y, p[2] * f, .8 + .28 * Math.abs(S(u * 22)), [B.hips, 1 - lw * .75, B.thL, lw * .75]]; }; b.set('cloth', 0x5a2596); b.surf(b.lo ? 8 : 22, b.lo ? 4 : 7, P(.004), { flip: true, ds: true }); if (!b.lo) { b.set('metal', k.metal); b.surf(44, 1, (u, v) => { const q = P(.006)(u, .965 + v * .035); return [q[0], q[1], q[2], 1, q[4]]; }, { ds: true }); } }
}

function lunaOutfit(b, k) {
  const D = b.D;
  b.leg(1, 'leather', 0x241e3a).leg(-1, 'leather', 0x241e3a); for (const s of [1, -1]) { b.boot(s, 0x2f2648, { h: .56, heel: .045, cuff: k.cloth2, fl: .06 }).legBand(s, .72, .024, 'leather', k.cloth2, .005).legBand(s, .3, .014, 'metal', k.metal, .009); b.weight(s > 0 ? B.thR : B.thL, 1); const p = b.lp(s, 0, .72, .014); b.at(p[0], .72, p[2], .1, 0, 0, () => { b.set('leather', 0x15101f); b.box(0, -.045, 0, .007, .05, .014, { b: .004 }); b.set('metal', k.metal); b.box(0, .035, 0, .006, .034, .01, { b: .004 }); b.box(0, .004, 0, .009, .006, .02, { b: .003 }); }); }
  // Corpete ajustado com costuras em V e luvas longas
  b.torso('leather', 0x352a52, { y0: .98, e: .003, y1: 1.5 }).torso('leather', k.cloth2, { e: .009, y0: 1.03, y1: 1.3, g: y => [-PI / 2 - .5 - .35 * sst(1.05, 1.3, y), PI * 1.5 + .5 + .35 * sst(1.05, 1.3, y) - PI * 2 + 0] }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .1, 1.03], [-PI / 2 + s * .42, 1.17], [-PI / 2 + s * .8, 1.3], [-PI / 2 + s * 1.15, 1.4]], .009, 'metal', k.metal, { e: .012 }).line([[-PI / 2 + s * .02, 1.47], [-PI / 2 + s * .35, 1.38], [-PI / 2 + s * .95, 1.31]], .008, 'leather', k.cloth2, { e: .007 }); for (let i = 0; i < 4; i++) b.line([[-PI / 2 - .16 - i * .02, 1.07 + i * .05], [-PI / 2 + .16 + i * .02, 1.07 + i * .05]], .006, 'metal', k.metal, { e: .012 });
  for (const s of [1, -1]) b.arm(s, 'cloth', 0x2b2344, { e: .003, y0: 1.2 }).arm(s, 'leather', 0x3a2f5a, { e: .006, y1: 1.27, y0: .9 }).armBand(s, 1.265, .022, 'leather', k.cloth2, .007).hand(s, 0x2a2240, { lay: 'leather', cuff: k.cloth2, cl: .03 });
  b.belt(0x15101f, k.metal, { pouch: [[-.55, .02], [-2.6, .02]], e: .012, h: .017 }); b.skirt('cloth', k.cloth, { y0: .46, gap: 1.05, flare: .11, wave: .06, trim: k.cloth2, tw: .025 }).cape('cloth', k.cloth, { y0: .2, y1: 1.44, w0: .14, w1: .34, tatter: .06, wrap: .13, z0: .118, z1: .1, lining: k.cloth2 });
  b.weight(B.chest, 1).set('cloth', k.cloth); b.surf(26, 5, (u, v) => { const t = lerp(-PI / 2 + .42, PI * 1.5 - .42, u), q = b.tp(t, lerp(1.37, 1.5, v), lerp(.044, .02, v)); return [q[0] * lerp(1.2, 1, v), q[1], q[2], .85 + .2 * v]; }, { ds: true, flip: true }); for (const s of [-1, 1]) { const p = b.tp(-PI / 2 + s * .46, 1.45, .034); b.weight(B.chest, 1).set('metal', k.metal); b.at(...p, 0, 0, 0, () => b.at(0, 0, 0, -PI / 2, 0, 0, () => b.loft([[-.004, .015], [.003, .013], [.006, .004]], 8))); }
  b.weight(B.chest, .6, B.neck, .4).set('cloth', 0x3a3058); b.surf(18, 4, (u, v) => { const t = u * PI * 2, r = D.neck * (1.35 - .18 * v) + .003 * S(v * 9); return [C(t) * r, 1.487 + v * .062, S(t) * r * 1.04 + .009, .8 + .25 * v]; }, { closed: true, flip: true, ds: true }); // gola que antes cobria a boca, agora baixada
}

const K = {
  kdoze(b, k, skin) {
    b.body({ fem: 1, sh: .186, sx: .19, ch: .123, bust: .0865, bustScale: 1.36, bustDrape: 0, wa: .095, hp: .162, hd: .114, neck: .0405 });
    const beach = skin === 'summer', Li = 0xbc78ff;
    if (beach) summerOutfit(b, k, 'kdoze');
    else classicOutfit(b, k);
    // Rosto: felino e anguloso. Olhos longos semicerrados com pupila em anel, sobrancelha preta cortada, batom escuro e sorriso torto com canino
    b.face3({ skin: k.skin, eye: 0x7a1cff, eg: .5, ring: 0xe6c8ff, brow: 0x1a1220, ang: .3, arch: .0072, bw: .92, by: -.0022, slit: 1, lipc: 0x901448, lip: 1.14, smirk: .0038, smile: .0036, mw: .0212, fang: 1, shadow: 0x3a1068, shadowK: .95, wing: 2.6, lashK: 1.6, blush: .35, w: .95, jaw: .66, chin: .6, cheek: 1.36, nose: .64, tilt: .25, ew: .0268, eh: .0104, el: .0066, iris: .0121 });
    // Marcas de régua na maçã direita do rosto, delineado gráfico e argola no nariz
    for (let i = 0; i < 5; i++) { const x = .033 + i * .0066, y = .0575 + i * .0026; b.warpaint([[x, y, .0012], [x - .0004, y - (i % 2 ? .005 : .0092), .001]], 0x8a2cf0, .8, .0016); } for (const s of [1, -1]) b.warpaint([[s * .0665, .1085, .0016], [s * .0725, .1185, .0009]], 0x120a18, 0, .0014); b.weight(B.head, 1); b.H(() => { b.set('metal', 0xe8e4f0); b.tube(Array.from({ length: 9 }, (_, i) => { const a = -2.5 + i / 8 * 4.1; return [.0068 + C(a) * .0036, .0535 + S(a) * .0036, -.1035 - .001 * i / 8]; }), .0008, 4); });
    if (!beach) {
      const D = b.D, O = 0x1b1622;
      b.weight(B.neck, 1).set('leather', O); b.surf(20, 3, (u, v) => { const t = u * PI * 2, r = D.neck * 1.05 + (v > .1 && v < .9 ? .0045 : 0); return [C(t) * r, 1.528 + v * .018, S(t) * r + .008, v > .1 && v < .9 ? 1 : .7]; }, { closed: true, flip: true }); b.set('metal', 0xd8d2e2); for (let i = -3; i <= 3; i++) if (i) { const a = -PI / 2 + i * .36, r = D.neck * 1.05 + .004; b.at(C(a) * r, 1.537, S(a) * r + .008, 0, -a, -PI / 2, () => b.loft([[-.002, .0048], [.017, .0005]], 5)); } b.set('crystal', Li, .8); b.at(0, 1.522, -D.neck - .003, 0, 0, 0, () => b.loft([[-.013, .001], [0, .0065, .005], [.008, .001]], 6, { flat: 1 }));
    }
    b.scalp(0x2a2432, { front: .2, temple: .152, side: .07, nape: -.012, th: .0045, k: () => .9 });
    b.locks({ col: 0xeae8ff, root: 0x8f88bc, tip: 0x8a2cf0, seed: 12 }, h => {
      const blk = { col: [.022, .016, .03], root: [.012, .01, .018], tip: rgb(0x7a34c8) }, B1 = { curl: .006, cf: 1.7, n: 14 };
      // Tudo nasce de uma risca à direita e cai para a esquerda: nuca repicada, cascata longa no ombro esquerdo
      h.fan(8, { ...blk, ...B1, az: [2.5, 5.0], el: .3, len: t => .17 + (beach ? .1 : .27) * t ** 3, w: .034, h: .4, stiff: .5, lift: .3, off: .004, wf: LW, tipAt: .7 });
      h.fan(9, { ...B1, az: [2.35, 5.05], el: .85, len: t => .21 + (beach || b.lo ? .08 : .3) * t ** 3, w: .037, h: .44, stiff: b.lo ? .45 : .66, lift: b.lo ? .12 : .36, off: .011, wf: LW, tipAt: .56 });
      h.fan(8, { ...B1, az: [2.0, 5.1], el: 1.2, len: t => .22 + (beach || b.lo ? .04 : .28) * t ** 3, w: .034, h: .46, stiff: b.lo ? .6 : .8, lift: b.lo ? .15 : .5, off: .02, wf: LW, tipAt: .6, r0: .8 });
      h.fan(5, { ...B1, az: [-1.5, -.98], el: b.lo ? [.35, .5] : [.8, 1.0], len: beach ? [.255, .22] : b.lo ? [.36, .3] : [.5, .42], w: .029, h: .5, stiff: b.lo ? .3 : .66, lift: b.lo ? .05 : .4, off: .014, wf: FW, tipAt: .5 });
      // Topete volumoso jogado para a esquerda e pontas que viram para fora
      h.fan(7, { az: [.62, -.75], el: [1.12, 1.04], len: [.21, .27], flow: [-1, -.62], w: .027, h: .55, stiff: .87, lift: .85, off: .017, taper: .82, tipAt: .78, jit: .06 }); h.fan(4, { az: [1.1, 2.1], el: 1.28, len: .2, flow: -1, w: .03, h: .5, stiff: .88, lift: .6, off: .022, taper: .8, tipAt: .9, jit: .05 }); h.fan(2, { ...blk, az: [-.2, -.42], el: 1.1, len: .25, flow: -.85, w: .015, stiff: .86, lift: .85, off: .024, taper: .8, tipAt: .75, jit: 0 });
      h.fan(5, { az: [2.5, 3.9], el: .35, len: .15, w: .024, h: .45, stiff: .8, lift: .75, off: .016, taper: .85, tipAt: .5 });
    });
    // Linhas raspadas na lateral, brincos de estrela grandes e grampos em prata
    b.weight(B.head, 1); b.H(() => { b.set('metal', 0xe0dcec);  for (const s of [-1, 1]) { b.set('metal', 0xe0dcec); if (s < 0) continue; for (let i = 0; i < 3; i++) b.tube(Array.from({ length: 7 }, (_, q) => { const a = q / 6 * PI * 2; return [.087 + C(a) * .0045, .098 - i * .0095, .013 + S(a) * .0045]; }), .001, 3); b.tube([[.084, .058, .006], [.087, .026, .003]], .0014, 4); b.at(.0875, .008, .002, 0, .6, 0, () => { for (let i = 0; i < 4; i++) b.at(0, 0, 0, 0, 0, i * PI / 4, () => b.box(0, 0, 0, i % 2 ? .008 : .0185, .0024, .002, { nb: 1 })); b.set('crystal', Li, .9).box(0, 0, 0, .004, .004, .003, { nb: 1 }); }); } });
  },
  vera(b, k, skin) {
    b.body({ fem: 1, sh: .172, ch: .11, bust: .052, bustScale: 1.16, bustDrape: 0,
      wa: .103, hp: .164, hd: .12, arm: 1.02, leg: 1.07, head: 1.22 });
    const T1 = 0x9a6238, G1 = 0xd8a04a;
    const beach = skin === 'summer';
    if (beach) summerOutfit(b, k, 'vera');
    else {
      // Calça de trabalho, coturno e avental de couro com bolsos
      b.leg(1, 'cloth', 0x6e5c49, { bag: .16, wrinkle: .0015 }).leg(-1, 'cloth', 0x6e5c49, { bag: .16, wrinkle: .0015 }); for (const s of [1, -1]) b.boot(s, 0x5a3422, { h: .33, k: 1.12, heel: .03, strap: k.metal, cuff: 0x7a4a2c, laces: 0xd8c090 });
      b.torso('cloth', 0xe8dcc0, { y0: 1.0, y1: 1.47, e: .002 }).torso('cloth', k.cloth, { e: .008, y0: 1.02, y1: 1.43, g: V0(y => .12 + .75 * sst(1.27, 1.43, y)), ds: true }).collar('cloth', k.cloth, { h: .05, r: .082, gap: .62, fl: .035 }); b.torso('leather', T1, { e: .015, y0: .96, y1: 1.3, g: y => [-PI / 2 - .95 + sst(1.14, 1.3, y) * .38, -PI / 2 + .95 - sst(1.14, 1.3, y) * .38], ds: true, seg: 22 }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .52, 1.285], [-PI / 2 + s * .58, 1.37], [-PI / 2 + s * .74, 1.44]], .02, 'leather', 0x6a4026, { e: .021 }).stud(-PI / 2 + s * .52, 1.275, .009, G1, { e: .021 });
      b.line([[-PI / 2 - .3, 1.19], [-PI / 2 + .3, 1.19]], .008, 'leather', 0x6a4026, { e: .021 }); b.skirt('leather', T1, { y0: .62, gap: .95, flare: .05, e: .016, wave: .012, trim: 0x6a4026, tw: .02 }).belt(0x4a2c1e, k.metal, { pouch: [[-.45, .026], [-2.6, .026], [.4, .022]], e: .024, h: .025, pc: 0x7a4a2c });
      for (const s of [1, -1]) b.arm(s, 'cloth', k.cloth, { e: .01, y0: 1.17, wrinkle: .0015 }).armBand(s, 1.18, .035, 'cloth', 0x3f7c80, .014).arm(s, 'skin', k.skin, { y1: 1.19 }).hand(s, 0x8a5a34, { lay: 'leather', cuff: 0x8a5a34, k: 1.1, cl: .055, cb: G1 });
      // Mochila a vapor compacta
      b.hump(b => { b.set('metal', k.metal); b.box(0, 1.25, .165, .105, .13, .05, { b: .025 }); for (const s of [-1, 1]) b.at(s * .07, 1.14, .225, 0, 0, 0, () => { b.set('metal', 0x2f6266); b.loft([[0, .02], [.02, .042], [.22, .042], [.25, .018]], 12); b.set('gold', G1); b.loft([[.05, .045], [.068, .045]], 12); b.loft([[.16, .045], [.178, .045]], 12); }); b.set('gold', G1); b.tube([[.07, 1.38, .225], [.07, 1.45, .215], [.02, 1.47, .19]], .011, 6); b.tube([[-.1, 1.38, .2], [-.135, 1.6, .21]], .015, 7); b.loft([[1.58, .021, .021, -.135, .21], [1.63, .026, .026, -.135, .21]], 8); b.at(0, 1.25, .225, PI / 2, 0, 0, () => { b.loft([[0, .036], [.012, .036]], 14); b.set('plain', 0xfff0cc, .3); b.loft([[.012, .029], [.014, .029]], 14); }); });
      b.scarf(k.cloth2, { r: .062, tail: .1 });
    }
    // Rosto: sardas, olhos verdes e sorriso aberto
    b.face3({ skin: k.skin, eye: 0x3fa060, brow: 0x7a3016, arch: .005, lipc: 0xc86a5c, lip: 1.1, smile: .0036, teeth: 1, ang: .03, wing: .5, blush: .75, freckles: 1, w: 1.0, jaw: .9, chin: .9, nose: .78, tilt: .03, cheek: 1.25, ew: .0252, eh: .0158 });
    b.scalp(k.hair, { front: .194, temple: .152, side: .068, nape: .0, th: .012 });
    b.locks({ col: k.hair, root: 0x7a2c12, tip: 0xd87838, seed: 5 }, h => {
      h.fan(11, { az: [1.15, 5.13], el: .62, len: .19, dir: null, w: .026, h: .5, stiff: .92, lift: .1, off: .008, pull: (t, az) => [-S(az) * .5, .9, 1.2], hug: .9, tipAt: 1.2 }); // cabelo preso para cima
      h.fan(5, { az: [-.62, .5], el: 1.12, len: [.15, .1], flow: [-.75, .3], w: .024, h: .5, stiff: .82, lift: .5, off: .011, taper: .8, tipAt: .75, jit: .1 });
      for (const s of [-1, 1]) h.fan(2, { az: [s * 1.02, s * 1.28], el: [.86, .6], len: [.23, .17], w: .013, h: .6, stiff: .68, lift: .22, off: .009, curl: .008, cf: 3, tipAt: .6, wf: FW, n: 9 });
      const w = () => [B.ac1, 1]; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, r = .04; h.lock([0, .25, .5, .75, 1].map(t => { const q = a + t * 1.9, R = r * (1.05 - .35 * t); return [C(q) * R, .222 + S(t * PI) * .03 + (i % 3 - 1) * .008, .096 + S(q) * R]; }), { w: .024, h: .7, r0: .6, blunt: .2, tipAt: .7, wf: w }); } b.weight(B.ac1, 1).set('fur', 0x8a3416); b.blob(0, .222, .096, .036, .034, .034, 3, .06, 1);
      for (let i = 0; i < 4; i++) h.lock([0, .33, .66, 1].map(t => [(i - 1.5) * .016 * (1 + t), .25 + t * .045 - t * t * .03 * (i % 2), .105 + t * .035]), { w: .009, r0: .6, wf: w });
    });
    if (beach) return;
    b.weight(B.ac1, 1); b.H(() => { b.set('wood', 0xd8b060); b.at(-.01, .23, .098, 0, .3, 1.15, () => { b.loft([[-.095, .0045], [.075, .0045]], 6); b.set('plain', 0x2a2018); b.loft([[.075, .0045], [.09, .0005]], 6); }); });
    b.goggles(G1, 0x8ae0e0, .19, -.098, .5, { r: .1, rz: .117, bk: -.03 });
  },
  luna(b, k, skin) {
    b.body({ fem: 1, sh: .168, ch: .112, bust: .065, bustScale: 1.23, bustDrape: 0,
      wa: .096, hp: .166, hd: .122, arm: .97, leg: 1.055 });
    const beach = skin === 'summer';
    if (beach) summerOutfit(b, k, 'luna');
    else lunaOutfit(b, k);
    b.face3({ skin: 0xecd4cc, eye: 0x8fd4ff, eg: .5, brow: 0xa9a8c4, arch: .0062, lipc: 0xb07a94, lip: 1, smile: .0008, shadow: 0x5a78b8, shadowK: .5, wing: .9, blush: .3, w: .94, jaw: .75, chin: .72, ang: 0, eh: .0132, tilt: .02, nose: .74, mw: .0184, cheek: .85 });
    b.scalp(k.hair, { front: .196, temple: .156, side: .07, nape: .0, th: .008 });
    b.locks({ col: k.hair, root: 0xb0a8c8, tip: 0xc3aef0, seed: 8, body: .035 }, h => {
      h.fan(6, { az: [.42, -.86], el: [1.12, 1.0], len: [.12, .2], flow: [-.95, -.45], w: .021, h: .5, stiff: .82, lift: .4, off: .008, taper: .8, tipAt: .8, jit: .06 }); h.fan(3, { az: [.5, 1.0], el: [1.08, .9], len: [.13, .17], flow: [.6, .2], w: .018, h: .5, stiff: .8, lift: .35, off: .008, taper: .8, tipAt: .8, jit: .05 });
      for (const s of [-1, 1]) h.fan(3, { az: [s * .84, s * 1.12], el: [.8, .55], len: s < 0 ? [.42, .38] : [.36, .33], w: .021, h: .5, stiff: .6, lift: .1, off: .004, tipAt: .7, wf: FW, n: 9, curl: .004, cf: 2, pull: [0, -1, -.22] });
      if (beach) {
        // A nuca normalmente fica sob o capuz. Aqui as mechas caem até os ombros.
        const waves = { az: [1.2, 5.08], wf: LW, tipAt: .67, n: 10, curl: .006, cf: 1.5,
          stiff: b.lo ? .48 : .72, lift: b.lo ? .06 : .25 };
        h.fan(10, { ...waves, el: .35, len: .27, w: .032, off: .004 });
        h.fan(12, { ...waves, el: .95, len: .34, w: .032, off: .012 });
        h.fan(9, { ...waves, el: 1.28, len: .3, w: .028, off: .021 });
      }
    });
    if (beach) return;
    // Capuz aberto que emoldura o rosto
    b.weight(B.head, .85, B.chest, .15).set('cloth', k.cloth); b.H(() => { const pr = curve([[0, .092, .088, -.085, .044], [.14, .106, .106, -.02, .036], [.36, .11, .126, .07, .022], [.58, .107, .137, .15, .01], [.76, .092, .13, .212, .004], [.9, .058, .096, .256, .012], [1, .003, .006, .274, .045]]), f = (u, v, e = 0) => { const g = lerp(.84, .03, sst(.55, .93, v)), t = lerp(-PI / 2 + g, PI * 1.5 - g, u), q = pr(v), fr = clamp01(-S(t)); return [C(t) * (q[1] + e), q[3] - fr * .012 * v, S(t) * (q[2] + e) + q[4] - fr * .012, (.76 + .3 * v) * (1 + .05 * S(t * 7))]; }; b.surf(26, 17, (u, v) => f(u, v), { ds: true, flip: true, back: .42 }); b.set('cloth', k.cloth2); for (const s of [0, 1]) b.surf(1, 17, (u, v) => f(s ? 1 - .05 * (1 - u) : u * .05, v, .0035), { ds: true, flip: true }); });
  },
  rose(b, k, skin) {
    b.body({ fem: 1, sh: .174, ch: .113, bust: .064, bustScale: 1.23, bustDrape: 0,
      wa: .1, hp: .169, hd: .122, arm: 1, leg: 1.09 });
    const Lc = 0x4a2c1e, CR = 0xe6d4ac;
    const beach = skin === 'summer';
    if (beach) summerOutfit(b, k, 'rose');
    else {
      b.leg(1, 'leather', 0x755a3e, { wrinkle: .001 }).leg(-1, 'leather', 0x755a3e, { wrinkle: .001 }); for (const s of [1, -1]) b.boot(s, 0x5a3424, { h: .5, heel: .038, strap: k.metal, cuff: 0x7a4a30, spur: 0xc89a50 }); b.legBand(-1, .74, .03, 'leather', Lc, .005); b.weight(B.thL, 1); { const p = b.lp(-1, -.35, .72, .016); b.at(...p, .05, -.35, 0, () => { b.set('leather', Lc); b.box(0, -.03, 0, .008, .05, .016, { b: .004 }); b.set('wood', 0xb0905a); b.box(0, .038, 0, .007, .026, .01, { b: .004 }); }); }
      // Camisa creme aberta no colo, colete de caça marcado na cintura
      b.torso('skin', k.skin, { y0: 1.34 }).torso('cloth', CR, { y0: .98, y1: 1.47, e: .008, g: V0(y => .04 + .85 * sst(1.32, 1.47, y)), ds: true }).torso('leather', k.cloth, { e: .017, y0: 1.0, y1: 1.33, g: V0(y => .06 + .5 * sst(1.24, 1.33, y)), ds: true }).collar('cloth', CR, { h: .05, r: .078, gap: .8, fl: .03 }); for (let i = 0; i < 4; i++) for (const d of [1, -1]) b.line([[-PI / 2 - d * .13, 1.05 + i * .05], [-PI / 2 + d * .13, 1.08 + i * .05]], .005, 'leather', Lc, { e: .02 }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .5, 1.01], [-PI / 2 + s * .56, 1.15], [-PI / 2 + s * .62, 1.3]], .006, 'leather', 0x8a7a50, { e: .019 });
      for (const s of [1, -1]) b.arm(s, 'cloth', CR, { e: .009, y0: 1.08, wrinkle: .0018, puff: .006 }).armBand(s, 1.09, .03, 'cloth', CR, .013).arm(s, 'skin', k.skin, { y1: 1.1 }).hand(s, 0x5a3424, { lay: 'leather', cuff: 0x6a3a28, cl: .07, cb: 0xc89a50 });
      b.belt(Lc, 0xc89a50, { pouch: [[-.5, .024], [2.4, .028]], e: .015 }).skirt('leather', k.cloth, { y0: .76, gap: 1.05, flare: .07, wave: .03, trim: 0x8a7a50, tw: .015 }).holster(1, Lc, 0xb0a090).poncho('cloth', k.cloth2, 0xe0b068, { half: -1, A: [PI * .46, PI * 1.44], y0: 1.08, bands: [[.93, 1], [.78, .84]] }).strap(Lc, 1, { ammo: 0xe0b050, e: .026 }).scarf(k.cloth2, { r: .062, tail: .11 });
      b.hump(b => { b.set('leather', 0x5a3a28); b.at(.05, 1.22, .17, .1, 0, -.42, () => { b.loft([[-.2, .035], [-.19, .044], [.17, .048], [.18, .044]], 10); b.set('wood', 0xb0905a); for (let i = 0; i < 4; i++) b.tube([[C(i * 1.6) * .02, .1, S(i * 1.6) * .02], [C(i * 1.6) * .026, .28, S(i * 1.6) * .026]], .005, 4); b.set('fur', 0xd86a4a); for (let i = 0; i < 4; i++) b.box(C(i * 1.6) * .026, .26, S(i * 1.6) * .026, .003, .03, .012, { nb: 1 }); }); b.set('cloth', k.cloth); b.at(0, 1.05, .16, 0, 0, PI / 2, () => b.loft([[-.13, .042], [-.12, .052], [.12, .052], [.13, .042]], 12)); });
    }
    b.face3({ skin: k.skin, eye: 0x5f9a3c, brow: 0x5e2010, arch: .0046, ang: .13, lipc: 0xc2544a, lip: 1.15, smile: .0024, smirk: .0012, wing: .7, blush: .6, freckles: .7, w: .98, jaw: .99, chin: 1.0, nose: .88, eh: .0126, tilt: .13, mw: .0222, cheek: 1.1 });
    b.scalp(k.hair, { front: .194, temple: .152, side: .07, nape: -.01, th: .009 });
    b.locks({ col: k.hair, root: 0x5e1c10, tip: 0xcf5a30, seed: 21 }, h => {
      h.fan(9, { az: [1.3, 4.98], el: .55, len: t => .2 + .03 * S(t * PI), w: .028, h: .45, stiff: .7, lift: .15, off: .006, pull: (t, az) => [-S(az) * .55 + .12, -.8, .35], tipAt: 1.2, wf: LW });
      h.fan(6, { az: [.3, -.98], el: [1.0, .86], len: [.13, .22], flow: [-.9, -.3], w: .02, h: .5, stiff: .8, lift: .35, off: .01, taper: .8, tipAt: .75, jit: .07, curl: .003 }); h.fan(3, { az: [.42, 1.0], el: [.98, .85], len: [.15, .21], flow: [.65, .15], w: .018, h: .5, stiff: .78, lift: .35, off: .01, taper: .8, tipAt: .75, jit: .07 });
      for (const s of [-1, 1]) h.fan(1, { az: [s * 1.15, s * 1.15], el: .7, len: .27, w: .014, stiff: .66, lift: .25, off: .012, curl: .007, cf: 3, tipAt: .6, wf: FW, n: 9 });
      // No verão a trança cai por cima do ombro, sem o alforje nas costas.
      const braid = Array.from({ length: 12 }, (_, i) => {
        const t = i / 11;
        if (beach) return [.049 + .045 * S(t * 2.5), .034 - t * .36, .073 + .056 * sst(0, .65, t)];
        return [.055 + .035 * S(t * 2.4), .02 - t * .4, lerp(.085, -.055, sst(.12, .62, t)) - .03 * S(t * PI)];
      });
      h.braid(braid, .028, 0xd8a860, t => beach ? LW(t, braid[Math.round(t * 11)])
        : t < .3 ? [B.head, 1 - t * 2, B.chest, t * 2] : [B.chest, 1]);
    });
    if (beach) return;
    b.cowboy(0x8a6844, k.cloth2, { r: .215, curl: .045, droop: .02, pinL: .05, pinch: .2, y: .182, tilt: .13, edge: 0x5a3a24, on: b => b.at(.092, .05, .03, -.55, 0, -.55, () => { b.set('fur', 0xf0e0c0); b.box(0, .05, 0, .003, .055, .02, { tx: .5, tz: .8, b: .001 }); b.set('fur', 0xb03a22); b.box(0, .125, .002, .0032, .03, .017, { tz: .15, b: .001 }); }) });
  },
  nyx(b, k, skin) {
    b.body({ fem: 1, sh: .166, ch: .108, bust: .06, bustScale: 1.19, bustDrape: 0,
      wa: .097, hp: .163, hd: .12, arm: .97, leg: 1.04 });
    const Gd = 0xa8b060, Dk = 0x2a2018;
    const beach = skin === 'summer';
    if (beach) summerOutfit(b, k, 'nyx');
    else {
      b.leg(1, 'cloth', 0x3a2f44).leg(-1, 'cloth', 0x3a2f44); for (const s of [1, -1]) b.boot(s, 0x33261e, { h: .42, heel: .045, strap: Gd, laces: 0x8a9a4a, cuff: k.cloth2 });
      // Vestido-manto verde com corpete roxo e colo aberto
      b.torso('skin', k.skin, { y0: 1.34 }).torso('cloth', k.cloth, { y0: .98, y1: 1.45, e: .008, g: V0(y => .02 + .72 * sst(1.34, 1.45, y)), ds: true }).torso('leather', k.cloth2, { e: .014, y0: 1.02, y1: 1.27 }).line([[-PI / 2 - .9, 1.27], [-PI / 2 - .4, 1.295], [-PI / 2, 1.262], [-PI / 2 + .4, 1.295], [-PI / 2 + .9, 1.27]], .011, 'gold', Gd, { e: .016 }); for (let i = 0; i < 4; i++) for (const d of [1, -1]) b.line([[-PI / 2 - d * .15, 1.055 + i * .048], [-PI / 2 + d * .15, 1.088 + i * .048]], .006, 'gold', Gd, { e: .018 });
      for (const s of [1, -1]) { b.arm(s, 'cloth', k.cloth, { e: .008, y0: 1.12, puff: .008 }).arm(s, 'cloth', 0x3a2f44, { e: .003, y1: 1.12, y0: .9 }); b.set('cloth', k.cloth); const u = s > 0 ? B.uaR : B.uaL; b.surf(16, 5, (a, v) => { const y = lerp(1.15, .95, v), p = b.ap(s, a * PI * 2, y, .009 + v * v * .05); return [p[0], y - .02 * v * S(a * PI * 2), p[2], 1.02 - .2 * v, mixW(u + 1, u, (y - 1.1) / .09)]; }, { closed: true, flip: s < 0, ds: true }); b.armBand(s, .957, .014, 'gold', Gd, .056).hand(s, 0x3a2a40, { lay: 'leather', cuff: 0x3a2a40, cl: .03 }); }
      b.skirt('cloth', k.cloth, { y0: .2, gap: .62, flare: .19, wave: .07, trim: k.cloth2, tw: .07, te: 1 }).belt(Dk, Gd, { pouch: [[-.35, .022], [-2.8, .022], [.5, .024]], e: .022, pc: 0x4a3020 }); for (let i = 0; i < 4; i++) { const a = -PI / 2 + (i - 1.5) * .42, p = b.tp(a, .93, .045); b.weight(B.hips, 1).set('crystal', [0xa8f060, 0xc080f0, 0xffb050, 0x70e0c0][i], .8); b.at(p[0], .93, p[2], 0, 0, 0, () => { b.loft([[-.036, .008], [-.026, .017], [.0, .017], [.016, .007], [.028, .008]], 8); b.set('wood', 0xb89060); b.loft([[.028, .007], [.04, .006]], 6); }); }
      b.hump(b => { for (const s of [-1, 1]) { b.set('crystal', s > 0 ? 0xa8f060 : 0xc080f0, .7); b.at(s * .064, 1.13, .165, .05, 0, s * -.06, () => { b.loft([[0, .038], [.03, .049], [.2, .049], [.23, .026]], 14); b.set('gold', Gd); b.loft([[-.02, .043], [.02, .053]], 14); b.loft([[.22, .029], [.26, .029], [.27, .018]], 12); b.loft([[.1, .052], [.115, .052]], 14); }); } });
      b.weight(B.chest, 1).set('leather', k.cloth2); b.surf(30, 7, (u, v) => { const g = .5, t = lerp(-PI / 2 + g, PI * 1.5 - g, u), y = lerp(1.35, 1.49, v), q = b.tp(t, y, lerp(.05, .014, v)); return [q[0] * lerp(1.16, 1, v), y - .025 * (1 - v) * Math.abs(C(t)), q[2], (.8 + .28 * v) * (1 + .1 * S(t * 9) * (1 - v))]; }, { ds: true, flip: true }); { const L0 = u => { const g = .5, t = lerp(-PI / 2 + g, PI * 1.5 - g, u), q = b.tp(t, 1.35, .053); return [q[0] * 1.165, 1.35 - .025 * Math.abs(C(t)), q[2]]; }; b.set('gold', Gd); b.tube(Array.from({ length: 21 }, (_, i) => L0(i / 20)), .005, 5); }
      // Respirador pendurado no pescoço: o rosto aparece
      b.weight(B.chest, 1).set('leather', Dk); b.at(0, 1.44, -.105, -.35, 0, 0, () => { b.loft([[-.026, .024, .016], [-.016, .034, .025], [.016, .032, .023], [.026, .02, .014]], 10); for (const s of [-1, 1]) { b.set('gold', Gd); b.at(s * .034, -.006, -.006, PI / 2, 0, s * -.7, () => b.loft([[-.024, .016], [.0, .018], [.004, .013]], 8)); } }); b.set('leather', Dk); for (const s of [-1, 1]) b.tube([[s * .03, 1.445, -.1], [s * .062, 1.475, -.05], [s * .06, 1.495, .02]], .005, 4);
    }
    b.face3({ skin: 0xc99a78, eye: 0x86d838, eg: .4, brow: 0x1c2a18, arch: .006, ang: .15, lipc: 0x7a3a62, lip: 1.18, smile: .002, smirk: .0016, shadow: 0x4a7a3a, shadowK: .55, wing: 1.35, blush: .42, w: .95, jaw: .76, chin: .92, nose: 1.04, eh: .0116, tilt: .2, cheek: 1.32, mole: [.024, .032] });
    b.scalp(0x263a22, { front: .195, temple: .155, side: .07, nape: -.01, th: .01 });
    b.locks({ col: 0x2a4224, root: 0x141f12, tip: 0x7ac04a, seed: 31 }, h => {
      const W0 = { curl: .009, cf: 3.2, n: 10 }; h.fan(9, { ...W0, az: [1.4, 4.9], el: .5, len: .44, w: .036, h: .45, stiff: .6, lift: .25, off: .008, wf: LW, tipAt: .75 }); h.fan(8, { ...W0, az: [1.2, 5.1], el: .95, len: .4, w: .032, h: .45, stiff: .7, lift: .25, off: .016, wf: LW, tipAt: .75 });
      for (const s of [-1, 1]) h.fan(3, { ...W0, az: [s * .95, s * 1.35], el: [.88, .7], len: [.38, .42], w: .024, h: .5, stiff: .62, lift: .28, off: .01, wf: FW, tipAt: .7 });
      for (const s of [-1, 1]) h.fan(4, { az: [s * .06, s * .85], el: [1.02, .9], len: [.14, .2], flow: [s * .85, s * .3], w: .021, h: .5, stiff: .8, lift: .35, off: .011, taper: .8, tipAt: .85, jit: .05, curl: .003 });
    });
    if (beach) return;
    b.weight(B.head, 1); b.H(() => b.at(.004, .182, .014, .14, 0, -.06, () => { b.brim(0, .088, .235, k.cloth, { curl: -.012, droop: .03, lay: 'cloth', wave: .012, edge: 0x2a3420 }); b.set('cloth', k.cloth); b.surf(18, 12, (u, v) => { const t = u * PI * 2, q = curve([[0, .1, .119, 0, 0, 0], [.16, .093, .11, .05, 0, 0], [.4, .07, .082, .12, 0, .01], [.62, .046, .053, .195, .006, .035], [.82, .026, .03, .25, .026, .075], [1, .002, .003, .262, .06, .125]])(v), f = 1 + .05 * S(t * 3 + v * 14); return [C(t) * q[1] * f + q[4], q[3], S(t) * q[2] * f + q[5], .85 + .2 * v]; }, { closed: true, flip: true }); b.set('leather', k.cloth2); b.surf(18, 2, (u, v) => { const t = u * PI * 2; return [C(t) * (.103 - v * .005), .003 + v * .034, S(t) * (.122 - v * .006), 1]; }, { closed: true, flip: true }); b.set('gold', Gd); b.at(0, .02, -.124, PI / 2, 0, 0, () => b.loft([[-.003, .02], [.004, .019], [.004, .013]], 8)); b.set('crystal', 0xa8f060, .9); b.blob(0, .02, -.128, .01, .012, .006, 1, 0, 1); }));
  },
  aurora(b, k, skin) {
    b.body({ fem: 1, sh: .171, ch: .116, bust: .072, bustScale: 1.26, bustDrape: 0,
      wa: .101, hp: .172, hd: .125, arm: .98, leg: 1.08 });
    const Go = k.metal;
    const beach = skin === 'summer';
    if (beach) summerOutfit(b, k, 'aurora');
    else {
      b.leg(1, 'cloth', 0xd8c49c).leg(-1, 'cloth', 0xd8c49c); for (const s of [1, -1]) b.boot(s, 0xc39a58, { h: .32, heel: .036, strap: Go, cuff: Go });
      // Vestido claro cruzado, cintura dourada e sol no peito
      b.torso('skin', k.skin, { y0: 1.34 }).torso('cloth', k.cloth, { y0: .98, y1: 1.42, e: .007, g: V0(y => .02 + .8 * sst(1.33, 1.42, y)), ds: true }).torso('gold', Go, { e: .01, y0: 1.055, y1: 1.15 }).torso('cloth', k.cloth2, { e: .009, y0: 1.145, y1: 1.19 }); for (const s of [1, -1]) b.line([[-PI / 2 - s * .35, 1.19], [-PI / 2 + s * .35, 1.31], [-PI / 2 + s * .84, 1.42]], .024, 'gold', Go, { e: .009 }).line([[-PI / 2 + s * .84, 1.41], [-PI / 2 + s * .95, 1.46]], .02, 'gold', Go, { e: .007 }); { const p = b.tp(-PI / 2, 1.255, .016); b.weight(B.chest, 1).set('crystal', 0xffe090, 1); b.blob(...p, .017, .017, .009, 1, 0, 1); b.set('gold', Go); ring(8, a => b.at(p[0] + C(a) * .028, p[1] + S(a) * .028, p[2] + .002, 0, 0, a - PI / 2, () => b.loft([[-.006, .0055], [.012, .001]], 4))); }
      for (const s of [1, -1]) { b.arm(s, 'skin', k.skin).hand(s, k.skin, { nail: Go }).armBand(s, .955, .05, 'gold', Go, .005, { flare: .006 }).armBand(s, 1.29, .018, 'gold', Go, .003).armBand(s, 1.265, .007, 'gold', Go, .003); b.set('cloth', k.cloth2); const u = s > 0 ? B.uaR : B.uaL; for (const [y1, dy, c] of [[1.4, .1, k.cloth], [1.452, .1, k.cloth2]]) { b.set('cloth', c); b.surf(16, 5, (a, v) => { const t = lerp(-2.0, 2.0, a), y = lerp(y1, y1 - dy, v), p = b.ap(s, t, Math.min(1.43, y), .007 + v * .022 + (1.452 - y1) * .1); return [p[0] - s * .012 * (1 - v) * (y1 > 1.42 ? 1 : 0), y - .045 * v * C(t * .75), p[2], (.86 + .2 * (1 - v)) * (1 + .1 * S(t * 7) * v), [u, .7, B.chest, .3]]; }, { ds: true, flip: s > 0 }); } }
      b.skirt('cloth', k.cloth, { y0: .12, gap: .5, flare: .21, wave: .06, wn: 11, trim: Go, tl: 'gold', tw: .035, ew: .05 }).skirt('cloth', k.cloth2, { y0: .42, gap: 1.55, under: { y0: .12, flare: .21, wave: .06, wn: 11 }, trim: Go, tl: 'gold', tw: .025, ew: .05 }).belt(Go, 0, { e: .022, h: .014 }); { const p = b.tp(-PI / 2, .99, .034); b.weight(B.hips, 1).set('gold', Go); b.at(...p, 0, 0, 0, () => { b.at(0, 0, 0, -PI / 2, 0, 0, () => b.loft([[-.003, .032], [.004, .031], [.004, .023]], 12)); b.set('crystal', 0xffd070, .8); b.at(0, 0, 0, -PI / 2, 0, 0, () => b.loft([[0, .022], [.006, .012], [.008, .001]], 8)); }); b.set('cloth', k.cloth2); b.surf(4, 8, (u, v) => { const x = (u - .5) * lerp(.1, .15, v), k2 = clamp01(v * 2.5); return [x, lerp(.97, .4, v) - (v === 1 ? .035 * (1 - Math.abs(u * 2 - 1)) : 0), -lerp(.125, .185, v), 1.05 - .15 * v, [B.hips, 1 - k2, B.cfR, k2 * .5, B.cfL, k2 * .5]]; }, { ds: true, flip: false }); b.set('gold', Go); b.surf(4, 1, (u, v) => { const x = (u - .5) * .15; return [x, lerp(.45, .425, v) - .035 * (1 - Math.abs(u * 2 - 1)), -.187, 1.05, [B.cfR, .5, B.cfL, .5]]; }, { ds: true }); }
      b.cape('cloth', k.cloth, { y0: .26, y1: 1.45, w0: .125, w1: .27, z0: .105, z1: .25, wrap: .05, trim: Go, lining: k.cloth2 }); b.weight(B.chest, 1).set('gold', Go); b.surf(24, 3, (u, v) => { const t = u * PI * 2, q = b.tp(t, lerp(1.452, 1.492, v), .008); return [q[0], q[1] - .012 * clamp01(-S(t)) * (1 - v), q[2], .9 + .2 * v]; }, { closed: true, flip: true, ds: true });
    }
    b.face3({ skin: 0x8f5c40, eye: 0xf0a820, eg: .35, brow: 0x6a4422, arch: .006, lipc: 0xb85a4a, smile: .003, shadow: 0xe0a040, shadowK: .55, wing: 1, blush: .4, jaw: .94, chin: .88, cheek: 1.18, nose: .98, tilt: .16, ew: .0258, eh: .0136, mw: .0226, lip: 1.42 }).warpaint([[0, .142, .002], [0, .152, .0065], [0, .164, .001]], 0xffd070, .5); for (const s of [-1, 1]) b.warpaint([[s * .03, .073, .001], [s * .046, .069, .003], [s * .058, .073, .001]], 0xffd070, .4);
    b.scalp(k.hair, { front: .197, temple: .157, side: .072, nape: -.01, th: .01 });
    b.locks({ col: k.hair, root: 0xb98a3c, tip: 0xfff0c0, seed: 44 }, h => {
      const W0 = { curl: .006, cf: 2.2, n: 10 }; h.fan(9, { ...W0, az: [1.45, 4.85], el: .45, len: .5, w: .036, h: .45, stiff: .62, lift: .2, off: .008, wf: LW, tipAt: .7 }); h.fan(8, { ...W0, az: [1.2, 5.1], el: .95, len: .42, w: .032, h: .45, stiff: .7, lift: .22, off: .014, wf: LW, tipAt: .75 });
      for (const s of [-1, 1]) { h.fan(4, { az: [s * .04, s * .9], el: [1.12, .92], len: [.13, .2], flow: [s * .95, s * .35], w: .022, h: .5, stiff: .82, lift: .3, off: .01, taper: .8, tipAt: .8, jit: .04 }); h.fan(3, { ...W0, az: [s * 1.0, s * 1.36], el: [.85, .7], len: [.44, .4], w: .022, h: .5, stiff: .62, lift: .22, off: .01, wf: FW, tipAt: .65 }); }
      h.braid(Array.from({ length: 13 }, (_, i) => { const a = lerp(-2.6, -.54, i / 12) + PI / 2; return [S(a) * .098, .168 + .012 * C(a), -C(a) * .112 + .008]; }), .013, 0, () => [B.head, 1]);
    });
    if (beach) return;
    // Coroa solar
    b.weight(B.head, 1); b.H(() => { b.set('gold', Go, .06); b.surf(26, 2, (u, v) => { const t = u * PI * 2, r = .003 * (v === .5 ? 1 : 0); return [C(t) * (.101 + r), .168 + v * .014 - .008 * clamp01(-S(t)) + .012 * clamp01(-S(t)) ** 6, S(t) * (.119 + r) + .008, v === .5 ? 1.1 : .8]; }, { closed: true, flip: true, ds: true }); b.set('crystal', 0xffd880, 1); b.at(0, .184, -.114, 0, 0, 0, () => b.loft([[-.014, .001], [0, .0085, .005], [.02, .001]], 6)); b.set('gold', Go, .08); b.at(0, .19, .115, 0, 0, 0, () => { b.tube(Array.from({ length: 33 }, (_, i) => [C(i / 32 * PI * 2) * .175, S(i / 32 * PI * 2) * .175, 0]), .008, 6); b.tube(Array.from({ length: 33 }, (_, i) => [C(i / 32 * PI * 2) * .14, S(i / 32 * PI * 2) * .14, 0]), .0035, 5); ring(16, (a, i) => b.at(C(a) * .184, S(a) * .184, 0, 0, 0, a - PI / 2, () => b.loft([[-.01, .011], [i % 2 ? .045 : .085, .001]], 5))); }); for (const s of [-1, 1]) { b.set('gold', Go); b.at(s * .092, .045, .008, 0, 0, 0, () => b.loft([[-.024, .001], [-.006, .006, .004], [.012, .001]], 5)); } });
  },
  iris(b, k, skin) {
    b.body({ fem: 1, sh: .165, ch: .11, bust: .062, bustScale: 1.21, bustDrape: 0,
      wa: .095, hp: .167, hd: .121, arm: .96, leg: 1.05 });
    const Go = k.metal, Vi = 0x7a3a80;
    const beach = skin === 'summer';
    if (beach) summerOutfit(b, k, 'iris');
    else {
      b.leg(1, 'cloth', 0x4a2450, { bag: .12 }).leg(-1, 'cloth', 0x4a2450, { bag: .12 }); for (const s of [1, -1]) b.boot(s, 0x6a2f44, { h: .24, heel: .03, strap: Go, cuff: Go }).legBand(s, .275, .012, 'gold', Go, .012);
      // Blusa cigana de ombros caídos, corpete e moedas
      b.torso('skin', k.skin, { y0: 1.0 }).torso('cloth', 0xf0dcc8, { e: .008, y0: 1.2, y1: 1.4 }).torso('cloth', k.cloth, { e: .013, y0: 1.055, y1: 1.265, g: y => [-PI / 2 + .09, PI * 1.5 - .09] }).line([[-PI / 2 - 1.2, 1.265], [-PI / 2 - .45, 1.285], [-PI / 2 - .07, 1.25]], .012, 'gold', Go, { e: .015 }).line([[-PI / 2 + .07, 1.25], [-PI / 2 + .45, 1.285], [-PI / 2 + 1.2, 1.265]], .012, 'gold', Go, { e: .015 }).torso('gold', Go, { e: .016, y0: 1.05, y1: 1.064, nohem: 1 }); for (let i = 0; i < 4; i++) for (const d of [1, -1]) b.line([[-PI / 2 - d * .12, 1.085 + i * .042], [-PI / 2 + d * .12, 1.115 + i * .042]], .005, 'gold', Go, { e: .016 });
      b.set('cloth', 0xf0dcc8); b.surf(34, 6, (u, v) => { const t = u * PI * 2, q = b.tp(t, lerp(1.4, 1.335, v), .012), f = 1 + .02 * S(t * 14) * v, w = 1 + .33 * Math.pow(Math.abs(C(t)), 1.5); return [q[0] * w * f, q[1] + .012 - .03 * Math.abs(C(t)) * 1, q[2] * f - .004 * v, .84 + .2 * (1 - v) + .1 * S(t * 14) * v, [B.chest, 1]]; }, { closed: true, flip: false, ds: true }); b.set('gold', Go); b.tube(Array.from({ length: 29 }, (_, i) => { const t = i / 28 * PI * 2, q = b.tp(t, 1.4, .013), w = 1 + .33 * Math.pow(Math.abs(C(t)), 1.5); b.weight(B.chest, 1); return [q[0] * w, q[1] + .012 - .03 * Math.abs(C(t)), q[2]]; }), .0045, 4);
      for (const s of [1, -1]) { b.arm(s, 'skin', k.skin).hand(s, k.skin, { nail: 0xa03a8a }); b.arm(s, 'cloth', 0xf0dcc8, { e: .02, y0: 1.2, y1: 1.36, puff: .012, py: 1.29 }).armBand(s, 1.2, .016, 'gold', Go, .014); for (let i = 0; i < 4; i++) b.armBand(s, .915 + i * .02, .007, i === 2 ? 'crystal' : 'gold', i === 2 ? 0xb060e0 : Go, .004 + (i % 2) * .002, { tilt: .004 * (i % 2 ? 1 : -1) }); }
      b.skirt('cloth', k.cloth, { y0: .14, gap: .4, flare: .23, wave: .09, wn: 12, trim: Go, tl: 'gold', tw: .03, ew: .04 }).skirt('cloth', 0x9a3f66, { y0: .42, gap: 1.0, under: { y0: .14, flare: .23, wave: .09, wn: 12 }, trim: Go, tl: 'gold', tw: .02, ew: .04 }); b.set('cloth', k.cloth2); b.surf(30, 6, (u, v) => { const t = u * PI * 2, y = lerp(1.045, .93, v) + .035 * C(t + .4) * v, q = b.tp(t, Math.max(.9, y), .024 + .012 * v); return [q[0], y - .035 * v * clamp01(S(t * 1.5 + 1)), q[2], (.86 + .2 * (1 - v)) * (1 + .08 * S(t * 8 + v * 5)), [B.hips, 1]]; }, { closed: true, flip: false, ds: true }); b.set('gold', Go); ring(b.lo ? 6 : 13, a => { const y = .93 + .035 * C(a + .4) - .035 * clamp01(S(a * 1.5 + 1)) - .008, q = b.tp(a, Math.max(.9, y), .039); b.weight(B.hips, 1); b.at(q[0], y, q[2], 0, -a - PI / 2 + PI, 0, () => b.at(0, 0, 0, PI / 2, 0, 0, () => b.loft([[-.0015, .0125], [.0015, .0125]], 8))); });
      // Colar de moedas e gema
      b.weight(B.chest, 1).set('gold', Go); b.tube(Array.from({ length: 13 }, (_, i) => { const t = lerp(-PI + .5, -.5, i / 12); return b.tp(t, 1.475 - .05 * S(i / 12 * PI), .003); }), .0025, 4); for (let i = 1; i < 6; i++) { const t = lerp(-PI + .5, -.5, i / 6), q = b.tp(t, 1.468 - .05 * S(i / 6 * PI), .005); if (i === 3) { b.set('crystal', 0xc080ff, .8); b.at(...q, 0, 0, 0, () => b.loft([[-.018, .001], [0, .008, .005], [.008, .001]], 6)); b.set('gold', Go); } else b.at(...q, PI / 2, 0, 0, () => b.loft([[-.0012, .0075], [.0012, .0075]], 7)); }
    }
    b.face3({ skin: k.skin, eye: 0xe0569c, eg: .4, brow: 0x3c1a48, arch: .006, ang: .09, lipc: 0xb8405c, lip: 1.22, smile: .0026, smirk: .0014, shadow: 0x9a4ab0, shadowK: .62, wing: 1.4, blush: .62, w: .985, jaw: .92, chin: .76, eh: .0156, tilt: .05, nose: .72, cheek: 1.2, mw: .0196, mole: [.0275, .046] });
    b.scalp(k.hair, { front: .193, temple: .155, side: .07, nape: -.02, th: .01 });
    b.locks({ col: k.hair, root: 0x2e1038, tip: 0xc070d8, seed: 52 }, h => {
      const W0 = { curl: .009, cf: 2.4, n: 11 }; h.fan(10, { ...W0, az: [1.4, 4.9], el: .05, len: .5, w: .038, h: .5, stiff: .6, lift: .3, off: .01, wf: LW, tipAt: .75 }); h.fan(8, { ...W0, az: [1.25, 5.03], el: .22, len: .46, w: .034, h: .5, stiff: .68, lift: .3, off: .016, wf: LW, tipAt: .75 });
      for (const s of [-1, 1]) { h.fan(4, { ...W0, az: [s * .92, s * 1.35], el: [.56, .42], len: [.38, .44], w: .026, h: .5, stiff: .6, lift: .3, off: .012, wf: FW, tipAt: .7 }); h.fan(4, { az: [s * .12, s * .8], el: [.72, .62], len: [.08, .17], flow: [s * .95, s * .35], w: .018, h: .5, stiff: .8, lift: .2, off: .006, taper: .8, tipAt: .85, jit: .05, curl: .004 }); }
    });
    // Lenço de cabeça com moedas na testa e brincos de argola
    b.weight(B.head, 1); b.H(() => { const f = (u, v, e = 0) => { const t = u * PI * 2 - PI / 2, q = curve([[0, .1, .119, .15, .008], [.3, .103, .122, .19, .01], [.6, .088, .105, .232, .014], [.85, .05, .064, .262, .018], [1, .002, .003, .272, .02]])(v), bk = clamp01(S(t)); return [C(t) * (q[1] + e), q[3] - .055 * bk * (1 - v) + .012 * clamp01(-S(t)) * (1 - v), S(t) * (q[2] + e) + q[4], .86 + .18 * v + .05 * S(t * 7 + v * 6)]; }; b.set('cloth', Vi); b.surf(28, 10, (u, v) => f(u, v), { closed: true, flip: true }); b.set('gold', Go); b.surf(28, 1, (u, v) => f(u, v * .1, .003), { closed: true, flip: true }); for (let i = -3; i <= 3; i++) { const p = f(.5 * 0 + ((i * .035) + 1) % 1, 0, .004); b.at(p[0], p[1] - .008, p[2], 0, -i * .2, 0, () => b.at(0, 0, 0, PI / 2, 0, 0, () => b.loft([[-.0012, i ? .0085 : .011], [.0012, i ? .0085 : .011]], 7))); } b.set('crystal', 0xc080ff, 1); { const p = f(0, .3, .006); b.blob(p[0], p[1], p[2], .011, .015, .006, 1, 0, 1); } for (const s of [-1, 1]) { b.set('gold', Go); b.tube(Array.from({ length: 13 }, (_, i) => [s * (.09 + .004 * S(i / 12 * PI * 2)), .035 + C(i / 12 * PI * 2) * .023, .008 + S(i / 12 * PI * 2) * .023]), .0024, 4); } b.set('cloth', Vi); b.blob(0, .13, .13, .03, .022, .02, 4, .1, 1); });
    if (!beach) b.cape('cloth', Vi, { y1: 1.7, y0: .62, w0: .05, w1: .19, z0: .165, z1: .17, wrap: .03, free: 1, trim: Go });
  },
  silas(b, k) {
    b.body({ sh: .205, sx: .203, ch: .13, wa: .136, pec: .012 }); const D = b.D, DK = 0x3a2418, BR = 0xe0b050;
    b.leg(1, 'cloth', 0x45392f, { wrinkle: .0015 }).leg(-1, 'cloth', 0x45392f, { wrinkle: .0015 }); for (const s of [1, -1]) b.boot(s, 0x5a3322, { h: .42, spur: BR, strap: BR, cuff: 0x6e4430, toe: 0x8a7a68 });
    // Camisa aberta no colarinho, colete de couro e casaco longo de duelista
    b.torso('skin', k.skin, { y0: 1.38 }).torso('cloth', 0xe8dabc, { y0: .96, y1: 1.49, e: .005, g: V0(y => .02 + .5 * sst(1.38, 1.49, y)), ds: true }).torso('leather', 0x6e4632, { e: .012, y0: .97, y1: 1.4, g: V0(y => .04 + .62 * sst(1.2, 1.4, y)), ds: true }); for (let i = 0; i < 4; i++) b.stud(-PI / 2, 1.05 + i * .05, .0075, BR, { e: .016 }); b.weight(...spineW(1.12)).set('gold', BR); b.tube([b.tp(-PI / 2, 1.13, .02), b.tp(-PI / 2 + .3, 1.1, .02), b.tp(-PI / 2 + .62, 1.125, .02)], .0028, 4);
    for (const s of [1, -1]) b.arm(s, 'cloth', k.cloth, { e: .012, y0: .93, wrinkle: .0018 }).armBand(s, .95, .06, 'leather', 0x6e3a30, .014).hand(s, DK, { lay: 'leather', cuff: DK, cl: .03 }).holster(s, 0x6a4028, 0xc9a060);
    b.torso('cloth', k.cloth, { e: .025, y0: .97, y1: 1.485, g: V0(y => .62 + .22 * sst(1.2, 1.4, y)), ds: true }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .66, 1.0], [-PI / 2 + s * .64, 1.16], [-PI / 2 + s * .74, 1.32], [-PI / 2 + s * .84, 1.45]], .042, 'cloth', k.cloth2, { e: .029, h: .006 });
    b.skirt('cloth', k.cloth, { y0: .24, gap: .78, flare: .15, wave: .05, trim: 0x3a1c16, tw: .035 }).belt(DK, k.metal, { pouch: [[-2.3, .02]], e: .02 }).scarf(k.cloth2, { r: .07, tail: .08 }).collar('cloth', k.cloth, { h: .075, r: .1, fl: .034, gap: .95 }).strap(DK, 1, { ammo: BR, e: .02 }); { const p = b.tp(-PI / 2 - .55, 1.3, .034); b.weight(B.chest, 1).set('gold', k.metal); b.at(...p, 0, -.3, 0, () => b.at(0, 0, 0, -PI / 2, 0, 0, () => { b.loft([[-.003, .021], [.003, .021]], 12, { warp: t => C(t * 5) > 0 ? 1.12 : .68 }); b.loft([[.003, .009], [.006, .007]], 8); })); }
    // Rosto: queixo firme, barba por fazer e bigode curto aparado
    b.face3({ skin: k.skin, eye: 0x7f9a52, brow: 0x2a1a12, bw: 1.05, ang: .07, stubble: .8, beardc: 0x2b1b14, smirk: .003, smile: .001, jaw: 1.04, shadowK: .2 }).stache(0x3a2418, { m: .0055, l: .024, c: .0 });
    b.scalp(k.hair, { front: .19, temple: .13, side: .06, nape: .0, th: .009 }); b.locks({ col: 0x3a2418, root: 0x1d120d, tip: 0x5a3826, seed: 3 }, h => { h.fan(9, { az: [1.5, 4.78], el: .1, len: [.11, .11], w: .024, h: .5, stiff: .7, lift: .12, off: .006, tipAt: .8, taper: .7, curl: .003 }); for (const s of [-1, 1]) h.fan(2, { az: [s * 1.1, s * 1.35], el: [.6, .5], len: [.075, .09], w: .015, h: .5, stiff: .75, lift: .15, off: .005, tipAt: .8, taper: .7 }); h.fan(3, { az: [-.5, .35], el: .95, len: .075, flow: [-.6, .5], w: .017, h: .5, stiff: .78, lift: .3, off: .007, taper: .8, tipAt: .8 }); });
    b.cowboy(0x6a4230, 0x2b1b14, { r: .222, curl: .055, dip: .012, badge: k.metal, y: .176, tilt: .1, edge: 0x40281c });
  },
  atlas(b, k) {
    const BZ = 0xc88a44, ST = 0x8f979e; b.body({ sh: .262, sx: .268, ch: .162, wa: .186, wd: .138, hp: .182, hd: .138, pec: .012, arm: 1.36, leg: 1.25, lx: .12, head: 1.16, neck: .074 }); const D = b.D;
    b.leg(1, 'cloth', 0x5a4836).leg(-1, 'cloth', 0x5a4836); for (const s of [1, -1]) b.boot(s, 0x4a3426, { h: .44, k: 1.12, plate: ST, strap: BZ, cuff: ST }).kneepad(s, ST, BZ).legBand(s, .7, .05, 'metal', ST, .01).legBand(s, .7, .012, 'gold', BZ, .014);
    // Couraça larga com núcleo aceso
    b.torso('leather', k.cloth, { y1: 1.52 }).torso('metal', ST, { e: .026, y0: 1.16, y1: 1.46, seg: 26 }).torso('metal', 0x6e767e, { e: .02, y0: 1.03, y1: 1.17 }).torso('gold', BZ, { e: .029, y0: 1.155, y1: 1.18, nohem: 1 }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .16, 1.18], [-PI / 2 + s * .5, 1.27], [-PI / 2 + s * .62, 1.45]], .016, 'gold', BZ, { e: .03 }); ring(b.lo ? 0 : 9, a => b.stud(a, 1.1, .009, BZ, { e: .024 }));
    { const p = b.tp(-PI / 2, 1.335, .026); b.weight(B.chest, 1); b.at(...p, 0, 0, 0, () => b.at(0, 0, 0, -PI / 2, 0, 0, () => { b.set('gold', BZ); b.loft([[-.01, .066], [.012, .064], [.018, .052], [.012, .046]], 16, { cap: false }); b.set('plain', 0xffa040, 1); b.loft([[.004, .05], [.014, .036], [.016, .002]], 12, { cap: false }); b.set('metal', 0x4a4a50); for (const x of [-.022, .022]) b.box(x, .019, 0, .004, .004, .046, { nb: 1 }); })); }
    b.arm(1, 'cloth', 0x6a4c36, { e: .008, wrinkle: .002 }).armBand(1, .98, .12, 'metal', ST, .012, { flare: .008 }).armBand(1, 1.04, .014, 'gold', BZ, .019).hand(1, 0x4a2c1e, { lay: 'leather', k: 1.22 });
    // Braço mecânico
    b.arm(-1, 'metal', ST, { e: .008 }).hand(-1, 0x9aa0a8, { lay: 'metal', k: 1.32 }).armBand(-1, .97, .1, 'metal', 0x6e767e, .016, { flare: .008 }).armBand(-1, 1.145, .05, 'gold', BZ, .012).armBand(-1, 1.02, .014, 'gold', BZ, .024).armBand(-1, .94, .014, 'plain', 0xffa040, .024, { glow: .8 }); const X = -D.sx; b.weight(B.faL, 1).set('gold', BZ); b.tube([[X - .07, 1.1, .02], [X - .078, .95, .02]], .012, 7); b.weight(B.uaL, 1); b.tube([[X - .072, 1.34, .02], [X - .078, 1.18, .02]], .016, 7);
    for (const s of [1, -1]) b.pauldron(s, 'metal', ST, { k: 1.42, n: 2, trim: BZ, riv: 0xe0b060, rot: -.24 });
    b.belt(0x3a2418, BZ, { e: .024, pouch: [[.3, .032], [2.8, .032]] }).skirt('leather', k.cloth, { y0: .62, gap: .85, flare: .05, e: .026, wave: .012, trim: BZ, tl: 'gold', tw: .018 });
    b.hump(b => { b.set('metal', 0x5a6268); b.box(0, 1.3, .2, .135, .13, .06, { b: .03 }); b.set('gold', BZ); b.box(0, 1.3, .262, .07, .06, .006, { b: .004 }); b.set('plain', 0xffa040, .8); b.box(0, 1.3, .268, .05, .012, .004, { nb: 1 }); for (const s of [-1, 1]) { b.set('metal', 0xa85a38); b.loft([[1.38, .032, .032, s * .1, .22], [1.6, .029, .029, s * .115, .245], [1.61, .04, .04, s * .115, .245], [1.66, .04, .04, s * .115, .245]], 10); } });
    // Rosto: olhar gentil, maxilar forte, barba cheia bem cuidada e corte moicano curto
    b.collar('metal', ST, { h: .055, r: .115, gap: .9, fl: .02 }).face3({ skin: k.skin, eye: 0xb0702c, brow: 0x1c1512, bw: 1.25, ang: .02, arch: .004, jaw: 1.1, chin: 1.08, w: 1.03, smile: .0045, nose: 1.1, beardc: 0x1c1512, stubble: .35 }).beard(0x241a15, { l: .014, m: .008, chin: .7, sides: .05, n: 13, w: .017 });
    b.scalp(k.hair, { front: .19, temple: .15, side: .075, nape: .02, th: .0035 }).locks({ col: 0x2a1e18, root: 0x120d0a, tip: 0x4a3628, seed: 6 }, h => { h.fan(8, { az: [-.55, .55], el: 1.1, len: .07, flow: 0, dir: null, w: .02, h: .8, stiff: .92, lift: .9, off: .014, pull: [0, .1, 1], hug: .4, taper: .8, r0: .8 }); for (let j = 0; j < (b.lo ? 2 : 4); j++) h.fan(4, { az: [-.75, .75], el: 1.25 + j * .02, len: .07 + j * .022, w: .021, h: .8, stiff: .9, lift: .6, off: .016, pull: [0, 0, 1], hug: .5, taper: .8, r0: .8 }); });
  },
  elias(b, k) {
    b.body({ sh: .188, sx: .19, ch: .12, wa: .13, wd: .097, arm: .95, leg: .97 }); const Go = k.metal, LT = 0x6a4630, WH = 0xf4ecd8;
    b.leg(1, 'cloth', 0x4f4a46).leg(-1, 'cloth', 0x4f4a46); for (const s of [1, -1]) b.boot(s, 0x4a3224, { h: .27, laces: 0xc8b48c, cuff: LT });
    // Camisa, colete petróleo com botões e sobretudo claro de médico de fronteira
    b.torso('cloth', WH, { y1: 1.5, e: .003 }).torso('cloth', k.cloth2, { e: .011, y0: .96, y1: 1.42, g: V0(y => .02 + .6 * sst(1.24, 1.42, y)), ds: true }); for (let i = 0; i < 4; i++) b.stud(-PI / 2 + .07, 1.03 + i * .055, .0075, Go, { e: .015 }); b.weight(...spineW(1.12)).set('gold', Go); b.tube([b.tp(-PI / 2 + .1, 1.15, .018), b.tp(-PI / 2 + .35, 1.11, .02), b.tp(-PI / 2 + .62, 1.14, .018)], .0026, 4);
    b.weight(B.chest, .6, B.neck, .4).set('cloth', 0x8c3b30); b.at(0, 1.472, -.082, .25, 0, 0, () => { for (const s of [-1, 1]) b.at(s * .024, 0, 0, 0, 0, s * .15, () => b.box(0, 0, 0, .022, .014, .008, { tx: 1, b: .005 })); b.box(0, 0, -.004, .009, .01, .009, { b: .004 }); }); b.collar('cloth', WH, { h: .05, r: .07, gap: .35, fl: .008 });
    for (const s of [1, -1]) b.arm(s, 'cloth', k.cloth, { e: .014, y0: .935, wrinkle: .0018 }).armBand(s, .955, .045, 'cloth', k.cloth2, .016).hand(s, k.skin);
    b.torso('cloth', k.cloth, { e: .024, y0: .97, y1: 1.485, g: V0(y => .6 + .15 * sst(1.2, 1.4, y)), ds: true }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .63, 1.02], [-PI / 2 + s * .6, 1.17], [-PI / 2 + s * .66, 1.32], [-PI / 2 + s * .8, 1.45]], .046, 'cloth', 0xf0e6cc, { e: .029, h: .006 });
    b.skirt('cloth', k.cloth, { y0: .28, gap: .72, flare: .13, wave: .045, trim: k.cloth2, tw: .035 }).belt(LT, Go, { e: .02, pouch: [[-1.1, .024], [-2, .024]], pc: 0x7a5238 }).strap(LT, -1, { e: .029, buckle: Go }).collar('cloth', k.cloth, { h: .06, r: .098, fl: .034, gap: .95 });
    // Maleta de médico e frascos no peito
    b.weight(B.hips, 1).set('leather', 0x84543a); b.at(-.225, .92, .05, 0, .2, 0, () => { b.box(0, 0, 0, .042, .075, .105, { b: .02 }); b.set('gold', Go); b.box(0, .076, 0, .01, .006, .05, { b: .003 }); b.set('plain', 0xf8f4ea); b.box(-.044, 0, 0, .003, .034, .034, { b: .002 }); b.set('cloth', 0xc03840); b.box(-.047, 0, 0, .003, .026, .009, { nb: 1 }); b.box(-.047, 0, 0, .003, .009, .026, { nb: 1 }); }); b.weight(B.chest, 1); { const p = b.tp(-PI / 2 - .82, 1.345, .03); b.at(...p, 0, .62, 0, () => { b.set('leather', LT); b.box(0, -.008, 0, .044, .011, .008, { b: .004 }); for (let i = 0; i < 3; i++) { b.set('crystal', [0x8ff0b0, 0xffb060, 0x80c8ff][i], .5); b.at(-.026 + i * .026, 0, -.008, 0, 0, 0, () => b.loft([[-.03, .003], [-.024, .009], [.02, .009], [.028, .005]], 7)); b.set('wood', 0xb08a50); b.at(-.026 + i * .026, 0, -.008, 0, 0, 0, () => b.loft([[.028, .0055], [.038, .005]], 6)); } }); }
    // Rosto acolhedor: óculos finos, barba curta grisalha nas pontas, cabelo ondulado repartido
    b.face3({ skin: k.skin, eye: 0x6a4424, brow: 0x3a3028, ang: -.02, arch: .005, smile: .0045, jaw: .96, stubble: .3, beardc: 0x3a322c }).beard(0x4e443c, { l: .008, m: .006, chin: .5, sides: .034, n: 11, w: .016 }).specs(Go, { r: .0225, t: .0019 });
    b.scalp(0x40362f, { front: .19, temple: .145, side: .07, nape: .0, th: .009 }).locks({ col: 0x4e443c, root: 0x28211c, tip: 0x8a7e72, seed: 12 }, h => { h.fan(9, { az: [1.45, 4.83], el: .25, len: .12, w: .024, h: .5, stiff: .72, lift: .16, off: .006, curl: .004, tipAt: .85, taper: .75 }); for (const s of [-1, 1]) h.fan(3, { az: [s * .95, s * 1.4], el: [.78, .5], len: [.09, .085], w: .017, h: .5, stiff: .78, lift: .2, off: .006, tipAt: .8, taper: .7, curl: .003 }); h.fan(5, { az: [.45, -.7], el: [1.02, .95], len: [.09, .11], flow: [-.95, -.5], w: .02, h: .55, stiff: .82, lift: .45, off: .012, taper: .8, tipAt: .85, curl: .004 }); });
    b.weight(B.head, 1); b.H(() => b.at(.004, .192, .02, .05, 0, -.05, () => { b.brim(0, .088, .142, 0x4a403a, { curl: .02, droop: .002, lay: 'cloth', edge: 0x2e2622 }); b.set('cloth', 0x4a403a); b.surf(18, 7, (u, v) => { const t = u * PI * 2, q = curve([[0, .094, .112, 0], [.4, .096, .114, .045], [.75, .086, .103, .083], [.92, .056, .07, .096], [1, .002, .003, .097]])(v); return [C(t) * q[1], q[3], S(t) * q[2], .88 + .2 * v]; }, { closed: true, flip: true }); b.set('cloth', k.cloth2); b.surf(18, 2, (u, v) => { const t = u * PI * 2; return [C(t) * .0985, .003 + v * .024, S(t) * .1165, 1]; }, { closed: true, flip: true }); }));
  },
  brutus(b, k) {
    const BZ = 0xc88a44, LT = 0x5a3422; b.body({ sh: .262, sx: .268, ch: .168, wa: .2, wd: .15, hp: .19, hd: .145, pec: .018, belly: .03, arm: 1.42, leg: 1.24, lx: .12, head: 1.16, neck: .078, abs: .0 }); const D = b.D;
    b.leg(1, 'cloth', 0x5e4a3e, { bag: .14, wrinkle: .002 }).leg(-1, 'cloth', 0x5e4a3e, { bag: .14, wrinkle: .002 }); for (const s of [1, -1]) b.boot(s, 0x4a3024, { h: .36, k: 1.12, e: .012, plate: 0x7a7f86, strap: BZ, cuff: LT });
    // Peito largo à mostra, colete curto de couro, avental de demolidor
    b.torso('skin', k.skin, { y1: 1.52 }).muscles(0x8e5538); for (const s of [1, -1]) b.arm(s, 'skin', k.skin).hand(s, 0x4a2c1e, { lay: 'leather', k: 1.26, cuff: LT, cb: BZ }); b.torso('leather', 0x7e4a2e, { e: .014, y0: .98, y1: 1.47, g: V0(y => .56 + .3 * sst(1.2, 1.44, y)), ds: true }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .58, .99], [-PI / 2 + s * .58, 1.18], [-PI / 2 + s * .72, 1.34], [-PI / 2 + s * .87, 1.46]], .018, 'leather', LT, { e: .018 }).stud(-PI / 2 + s * .74, 1.2, .009, BZ, { e: .018 }).stud(-PI / 2 + s * .74, 1.12, .009, BZ, { e: .018 });
    b.weight(B.uaL, 1).set('plain', 0x4a2a3a); b.surf(10, 4, (u, v) => b.ap(-1, lerp(-.9, .9, u), lerp(1.27, 1.33, v) + .012 * S(u * PI * 4), .0012), { ds: true, flip: true }); b.surf(10, 1, (u, v) => b.ap(-1, lerp(-.9, .9, u), lerp(1.235, 1.247, v) + .012 * S(u * PI * 4), .0012), { ds: true, flip: true });
    b.strap(0x3a2418, 1, { w: .026, e: .02, ammo: 0xb8402a, buckle: BZ }).skirt('leather', k.cloth, { y0: .56, gap: .75, flare: .05, e: .02, wave: .012, trim: BZ, tl: 'gold', tw: .015 }).belt(0x3a2418, BZ, { e: .024, h: .028, y: .975, pouch: [[-.55, .032], [-2.55, .032]], pc: 0x7a4830 }); for (const s of [1, -1]) b.armBand(s, 1.0, .05, 'leather', LT, .004);
    b.pauldron(1, 'metal', 0x7a7f86, { k: 1.4, n: 2, trim: 0xb5522e, riv: BZ, spike: 0xa0a4aa });
    b.hump(b => { b.set('planks', 0xb04e30); b.at(0, 1.24, .27, 0, 0, PI / 2, () => { b.loft([[-.2, .086], [-.17, .1], [0, .116], [.17, .1], [.2, .086]], 14); b.set('metal', 0x5a5358); for (const y of [-.15, -.05, .05, .15]) b.loft([[y - .011, .1125 - Math.abs(y) * .06], [y + .011, .1125 - Math.abs(y) * .06]], 14); }); b.set('leather', 0xd8c090); b.tube([[.17, 1.29, .27], [.24, 1.38, .26], [.22, 1.49, .26]], .008, 5); b.set('plain', 0xffa040, 1.2); b.blob(.22, 1.51, .26, .016, .028, .016, 1, .1, 1); });
    // Rosto: sorriso largo, barba ruiva cheia e aparada, moicano
    b.face3({ skin: k.skin, eye: 0x4a90b8, eg: .1, brow: k.hair, bw: 1.35, ang: .0, arch: .005, jaw: 1.12, chin: 1.1, w: 1.03, smile: .0055, nose: 1.12, teeth: 1, beardc: 0x7a3a1c, scar: [[.05, .128, .036, .108]] }).beard(0xa0522a, { l: .02, m: .0095, chin: .9, sides: .095, n: 15, w: .02, lk: { curl: .004 } });
    b.scalp(0x6a3018, { front: .188, temple: .15, side: .075, nape: .02, th: .003 }).locks({ col: 0xb05a2c, root: 0x6a2c14, tip: 0xe08a44, seed: 14 }, h => { const n = b.lo ? 4 : 9; for (let j = 0; j < n; j++) { const a = lerp(.98, 2.95, j / (n - 1)), L = .06 + .035 * S(j / (n - 1) * PI); h.lock([0, .3, .65, 1].map(t => [0, .098 + S(a) * (.094 + t * L) + (1 - t) * 0, .012 - C(a) * (.108 + t * L * .8) + t * t * .035]), { w: b.lo ? .05 : .031, h: .85, r0: .95, taper: .9, blunt: .12, tipAt: .75 }); } });
    b.goggles(0xc87840, 0xffc060, .176, -.104, .45, { r: .099, rz: .117, bk: -.03 });
  },
  dante(b, k) {
    b.body({ sh: .216, sx: .214, ch: .134, wa: .136, wd: .1, pec: .014, arm: 1.1, leg: 1.04, neck: .058, abs: .002 }); const BK = 0x1c1618, SV = 0xb0b0ba;
    b.leg(1, 'leather', 0x332a2e).leg(-1, 'leather', 0x332a2e); for (const s of [1, -1]) b.boot(s, 0x2a2022, { h: .42, k: 1.04, plate: k.metal, strap: SV, cuff: 0x40282c }); b.legBand(1, .72, .022, 'leather', 0x5a1a20, .006).legBand(1, .67, .022, 'leather', 0x5a1a20, .006);
    // Camisa vinho-escura aberta no peito e sobretudo de gola alta
    b.torso('skin', k.skin, { y0: 1.16 }).muscles(0x9a5f42, { abs: 0 }).torso('cloth', 0x46363c, { y0: .96, y1: 1.47, e: .005, g: V0(y => .03 + .72 * sst(1.18, 1.47, y)), ds: true }).torso('leather', k.cloth, { e: .024, y0: .97, y1: 1.485, g: V0(y => .58 + .3 * sst(1.2, 1.42, y)), ds: true }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .6, .99], [-PI / 2 + s * .62, 1.18], [-PI / 2 + s * .74, 1.32], [-PI / 2 + s * .92, 1.46]], .034, 'cloth', k.cloth2, { e: .028, h: .005 }); { b.weight(B.chest, 1).set('metal', SV); b.tube(Array.from({ length: 11 }, (_, i) => b.tp(lerp(-PI / 2 - .62, -PI / 2 + .62, i / 10), 1.455 - .085 * S(i / 10 * PI), .006)), .0026, 4); const p = b.tp(-PI / 2, 1.355, .008); b.at(...p, 0, 0, 0, () => { b.box(0, 0, 0, .004, .015, .003, { nb: 1 }); b.box(0, .004, 0, .01, .0035, .003, { nb: 1 }); }); }
    b.arm(1, 'leather', k.cloth, { e: .012, y0: .93, wrinkle: .0015 }).armBand(1, .95, .04, 'cloth', k.cloth2, .014).hand(1, BK, { lay: 'leather', cuff: BK, cl: .03 }).arm(-1, 'leather', k.cloth, { e: .012, y0: 1.13, wrinkle: .0015 }).armBand(-1, 1.14, .03, 'cloth', k.cloth2, .015).arm(-1, 'skin', k.skin, { y1: 1.15 }).hand(-1, k.skin, { k: 1.03 }); for (let i = 0; i < 4; i++) b.armBand(-1, .95 + i * .036, .009, 'metal', SV, .003, { tilt: .013 }); for (let i = 0; i < (b.lo ? 0 : 3); i++) { const p = b.ap(-1, -PI / 2, .965 + i * .036, .008); b.weight(B.faL, 1).set('metal', 0xd0d0d8); b.box(...p, .006, .009, .004, { b: .002 }); }     b.skirt('leather', k.cloth, { y0: .2, gap: .72, flare: .16, wave: .06, trim: k.cloth2, tw: .035 }).collar('leather', k.cloth, { h: .115, r: .1, gap: .95, fl: .04 }).belt(BK, SV, { e: .02 }).strap(0x6a2028, -1, { buckle: SV, e: .029 }).pauldron(1, 'metal', 0x8a9098, { k: 1.12, n: 2, trim: k.cloth2, rot: -.3 }).scarf(k.cloth2, { r: .072, tail: .13 });
    b.weight(B.chest, 1).set('cloth', k.cloth2); for (const s of [-1, 1]) b.surf(3, 9, (u, v) => { const y = 1.48 - v * .56, q = clamp01(v * 1.6); return [s * .045 + (u - .5) * .075 * (1 + v * .5) + s * .03 * v, y - (v === 1 ? .03 * u : 0), .125 + v * .13 + .012 * S(u * 5 + v * 7), .85 + .25 * u, [B.chest, 1 - q, B.cb1, q]]; }, { ds: true, flip: true });
    // Rosto: olhos rubros, cicatriz fina, barba por fazer e cabelo escuro jogado
    b.face3({ skin: k.skin, eye: 0xc23a34, eg: .2, brow: 0x15100f, bw: 1.15, ang: .13, stubble: .6, beardc: 0x15100f, smirk: .0035, jaw: 1.05, chin: 1.04, shadow: 0x5a3a3a, shadowK: .35, scar: [[.05, .128, .041, .108], [.039, .078, .03, .052]] });
    b.scalp(0x1c1514, { front: .192, temple: .145, side: .07, nape: .0, th: .01 }).locks({ col: 0x2a2022, root: 0x0c0908, tip: 0x5c3238, seed: 17 }, h => { h.fan(10, { az: [1.3, 4.98], el: .3, len: .14, w: .026, h: .5, stiff: .74, lift: .2, off: .007, tipAt: .85, taper: .75 }); h.fan(7, { az: [1.55, 4.73], el: .95, len: .15, w: .028, h: .55, stiff: .8, lift: .2, off: .012, tipAt: .85, taper: .75 }); h.fan(6, { az: [.55, -.95], el: [1.08, .95], len: [.12, .15], flow: [-.95, -.35], w: .022, h: .55, stiff: .82, lift: .5, off: .013, taper: .8, tipAt: .85, jit: .08 }); h.fan(3, { az: [.6, 1.2], el: [1.0, .75], len: [.1, .11], flow: [.6, .1], w: .02, h: .55, stiff: .8, lift: .35, off: .01, taper: .8, tipAt: .85 }); h.fan(1, { az: [-1.18, -1.18], el: .65, len: .11, w: .016, h: .5, stiff: .75, lift: .15, off: .006, tipAt: .85 }); });
  },
  crow(b, k) {
    b.body({ sh: .19, sx: .19, ch: .117, wa: .122, wd: .092, arm: .93, leg: .95, neck: .05 }); const Go = 0xb09a52, BK = 0x1c1e24, FT = [0x1a1d26, 0x2a3646, 0x223c4c];
    b.leg(1, 'cloth', 0x2c3038).leg(-1, 'cloth', 0x2c3038); for (const s of [1, -1]) b.boot(s, BK, { h: .46, strap: Go, cuff: 0x2a3646, toe: 0x4a4e58 });
    b.torso('cloth', 0x3f5f6c, { y1: 1.5 }).torso('leather', k.cloth, { e: .011, y0: .97, y1: 1.42, g: V0(y => .03 + .5 * sst(1.22, 1.42, y)), ds: true }).torso('leather', 0x15171c, { e: .015, y0: 1.04, y1: 1.12 }); for (let i = 0; i < 5; i++) for (const s of [1, -1]) b.stud(-PI / 2 + s * .16, 1.02 + i * .055, .006, Go, { e: .019 });
    for (const s of [1, -1]) b.arm(s, 'cloth', k.cloth, { e: .008, y0: .93 }).armBand(s, 1.0, .11, 'leather', 0x2c323c, .013).armBand(s, 1.045, .012, 'gold', Go, .018).armBand(s, .955, .012, 'gold', Go, .018).hand(s, BK, { lay: 'leather' });
    b.belt(0x18181c, Go, { pouch: [[-.6, .022], [-2.5, .022], [2.2, .022]], e: .02 }).skirt('cloth', k.cloth, { y0: .36, gap: .85, flare: .12, wave: .05, trim: 0x36505a, tw: .025 }).cape('cloth', 0x1c2028, { y0: .2, y1: 1.46, w0: .17, w1: .36, tatter: .1, wrap: .13, z0: .115, z1: .1, lining: 0x36505a });
    // Manto de penas em camadas
    for (const s of [1, -1]) for (let r = b.lo ? 1 : 0; r < 3; r++) { const n = b.lo ? 3 : 7; for (let i = 0; i < n; i++) { const t = lerp(-1.15, 1.45, i / (n - 1)), y = 1.468 - r * .042, R = .09 + r * .045 + b.D.sx - .11; b.weight(B.chest, .5, s > 0 ? B.uaR : B.uaL, .5).set('fur', FT[(i + r * 2) % 3]); const x = s * (.1 + C(t) * (R - .06)), z = .01 + S(t) * (.1 + r * .014); b.at(x, y, z, S(t) * -.5, 0, s * C(t) * (.95 - r * .22), () => { b.box(0, -.045, 0, b.lo ? .034 : .022, .055, .005, { tx: .55, b: .003 }); if (!b.lo) { b.set('fur', 0x4a6072); b.box(0, -.045, -.0045, .002, .05, .003, { nb: 1 }); } }); } }
    // Corvo no ombro
    b.weight(B.chest, .5, B.uaL, .5); b.at(-b.D.sx - .005, 1.5, .0, 0, .3, 0, () => { b.set('fur', 0x14161e); b.blob(0, .05, .01, .035, .042, .066, 2, .04, 1, { smooth: .3 }); b.blob(0, .103, -.042, .026, .026, .029, 2, .02, 1, { smooth: .3 }); b.set('fur', 0x2a3646); for (const s of [-1, 1]) b.at(s * .032, .055, .03, .25, 0, 0, () => b.box(0, 0, 0, .006, .024, .055, { tz: .5, b: .003 })); b.box(0, .035, .1, .018, .006, .045, { b: .003 }); b.set('metal', 0x5a5a60); b.at(0, .1, -.066, -PI / 2, 0, 0, () => b.loft([[-.005, .01], [.034, .001]], 5)); b.set('plain', 0xffd060, 1); for (const s of [-1, 1]) b.blob(s * .021, .11, -.054, .0045, .0045, .0045, 1, 0, 1); });
    b.scarf(k.cloth2, { r: .072, tail: .09 });
    // Meia-máscara de corvo: o maxilar e a boca ficam à mostra
    b.face3({ skin: k.skin, eye: 0xffd060, eg: .7, brow: 0, stubble: .8, beardc: 0x15151a, smirk: .0035, jaw: 1.0, chin: 1.02 });
    b.scalp(k.hair, { front: .19, temple: .145, side: .06, nape: -.01, th: .01 }).locks({ col: 0x1d2028, root: 0x08080a, tip: 0x3e5a70, seed: 19 }, h => { h.fan(10, { az: [1.35, 4.93], el: .2, len: .19, w: .025, h: .5, stiff: .7, lift: .2, off: .007, tipAt: .85, taper: .75, wf: LW }); for (const s of [-1, 1]) h.fan(3, { az: [s * .95, s * 1.35], el: [.75, .55], len: [.17, .2], w: .017, h: .5, stiff: .72, lift: .2, off: .012, tipAt: .85, taper: .7 }); h.fan(3, { az: [-.6, .45], el: .95, len: .08, flow: [-.6, .5], w: .017, h: .5, stiff: .78, lift: .3, off: .016, taper: .8, tipAt: .85 }); });
    b.weight(B.head, 1); b.H(() => { const F = b.fc; b.set('leather', 0x2a2c34); const M = (u, v, e) => { const a = lerp(-1.3, 1.3, u), ax = Math.abs(a), y = lerp(.066 + .012 * ax + .008 * Math.cos(a * 3) * (ax < .5 ? -1 : 0), .15 - .012 * ax, v), d = [S(a), 0, -C(a)], x = d[0] * .092, z = F.z(Math.max(-.066, Math.min(.066, x)), y); return ax < .72 ? [x, y, z - e] : [S(a) * (.09 + e), y, lerp(z, -C(a) * .1, sst(.6, 1.1, ax)) - e]; }; b.surf(20, 6, (u, v) => { const p = M(u, v, .007); return [...p, .85 + .3 * v]; }, { ds: true, flip: true }); b.set('gold', Go); for (const v of [0, 1]) b.tube(Array.from({ length: 21 }, (_, i) => M(i / 20, v, .008)), .0024, 4); b.set('leather', 0x1c1e26); b.at(0, .088, -.108, -PI / 2 - .35, 0, 0, () => { b.loft([[-.012, .021, .03], [.03, .017, .026], [.075, .0095, .017, 0, .006], [.108, .001, .002, 0, .016]], 8); b.set('gold', Go); b.loft([[.028, .0185, .0275], [.036, .0175, .0265]], 8, { cap: false }); }); for (const s of [-1, 1]) { b.at(s * .0362, .1, -.107, -PI / 2, 0, s * .28, () => { b.set('gold', Go); b.loft([[-.012, .0235], [.004, .0245], [.007, .021], [.004, .0185]], 14, { cap: false }); b.set('crystal', 0xffc850, .8); b.loft([[.001, .019], [.006, .011], [.007, .001]], 12, { cap: false }); }); } });
    b.cowboy(0x262933, Go, { r: .225, curl: .012, droop: .016, dip: .02, pinch: .05, y: .178, wave: .008, edge: 0x15171c, on: b => { for (let i = 0; i < 3; i++) b.at(-.092, .03, .02 + i * .022, -.7 - i * .15, 0, .45, () => { b.set('fur', FT[i]); b.box(0, .055, 0, .003, .055, .015, { tz: .4, b: .001 }); }); } });
  },
  kai(b, k) {
    b.body({ sh: .202, sx: .2, ch: .122, wa: .122, wd: .092, hp: .142, pec: .02, abs: .0055, arm: 1.02, leg: .98, neck: .052 }); const Go = 0xe0b050, RD = 0xc8502c, LN = 0xeadfc4;
    b.leg(1, 'cloth', k.cloth2, { bag: .95, by: .44, e: .012, y0: .29, wrinkle: .003 }).leg(-1, 'cloth', k.cloth2, { bag: .95, by: .44, e: .012, y0: .29, wrinkle: .003 }).leg(1, 'skin', k.skin, { nopelvis: 1, y1: .36 }).leg(-1, 'skin', k.skin, { nopelvis: 1, y1: .36 }); for (const s of [1, -1]) { b.boot(s, 0x8a5636, { h: .22, k: .96, strap: Go }); for (let i = 0; i < 3; i++) b.legBand(s, .215 + i * .036, .04, 'cloth', i % 2 ? LN : 0xd8c8a0, .011 + i * .002, { tilt: .006 * (i % 2 ? 1 : -1) }); }
    // Colete aberto, abdômen atlético e faixa na cintura
    b.torso('skin', k.skin, { y1: 1.52 }).muscles(0x7a4a30); for (const s of [1, -1]) { b.arm(s, 'skin', k.skin).hand(s, k.skin); for (let i = 0; i < 4; i++) b.armBand(s, .93 + i * .034, .036, 'cloth', i % 2 ? LN : 0xd8c8a0, .004 + i * .001, { tilt: .006 * (i % 2 ? 1 : -1) }); b.armBand(s, 1.3, .018, 'gold', Go, .003); } b.torso('cloth', k.cloth, { e: .014, y0: 1.04, y1: 1.47, g: V0(y => .66 + .2 * sst(1.25, 1.45, y)), ds: true }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .67, 1.045], [-PI / 2 + s * .68, 1.2], [-PI / 2 + s * .76, 1.34], [-PI / 2 + s * .87, 1.465]], .02, 'gold', Go, { e: .018 });
    b.torso('cloth', RD, { e: .017, y0: .965, y1: 1.075 }); for (const [a, c, d] of [[1.0, 1.045, 0], [1.03, .985, 1]]) b.line([[-PI, a], [-PI / 2, c], [0, a]], .02, 'cloth', d ? 0xe06a3c : 0xa83e24, { e: .021, h: .005 }); { const p = b.tp(-PI / 2 + .55, 1.01, .03); b.weight(B.hips, 1).set('cloth', RD); b.blob(...p, .026, .022, .016, 3, .1, 1); for (const [x0, l, c] of [[0, .42, RD], [.045, .34, 0xe06a3c]]) { b.set('cloth', c); b.surf(3, 8, (u, v) => { const q = clamp01(v * 2); return [p[0] + x0 * (.4 + v) + (u - .5) * .06 * (.6 + v * .7), p[1] - v * l - (v === 1 ? .025 * u : 0), p[2] - .012 - v * .05 + .01 * S(u * 5 + v * 6), .85 + .25 * u, [B.hips, 1 - q, B.cfR, q]]; }, { ds: true, flip: true }); } }
    b.pauldron(-1, 'leather', 0x8a5636, { k: .95, trim: Go }).strap(0x7a4a2c, -1, { buckle: Go }).scarf(k.cloth, { r: .075 }).cape('cloth', k.cloth, { y0: .75, y1: 1.46, w0: .09, w1: .18, z0: .118, z1: .1, wrap: .02, free: 1, tatter: .06 }); { b.weight(B.chest, 1).set('leather', 0x5a3422); b.tube(Array.from({ length: 11 }, (_, i) => b.tp(lerp(-PI / 2 - .75, -PI / 2 + .75, i / 10), 1.462 - .06 * S(i / 10 * PI), .006)), .0028, 4); b.set('wood', 0xe8dcc0); for (let i = 0; i < 5; i++) { const p = b.tp(-PI / 2 + (i - 2) * .17, 1.405 - .018 * (2 - Math.abs(i - 2)), .008); b.at(...p, 0, 0, (i - 2) * .12, () => b.loft([[-.018, .001], [.0, .0055], [.008, .004]], 5)); } }
    // Rosto: olhos turquesa vivos, sorriso confiante, turbante com joia
    b.face3({ skin: k.skin, eye: 0x38c0b8, eg: .3, brow: 0x1e120c, bw: 1.05, ang: .1, stubble: .7, beardc: 0x2a1a12, smirk: .003, smile: .0035, jaw: .99, chin: 1.0, shadow: 0x6a3a24, shadowK: .4 }).warpaint([[.028, .068, .0008], [.044, .066, .0028], [.058, .072, .0008]], 0xf0e4c8, 0).warpaint([[-.028, .068, .0008], [-.044, .066, .0028], [-.058, .072, .0008]], 0xf0e4c8, 0);
    b.scalp(k.hair, { front: .188, temple: .14, side: .062, nape: .0, th: .009 }).locks({ col: 0x3a2418, root: 0x1a100b, tip: 0x7a4a2a, seed: 23 }, h => { h.fan(8, { az: [1.5, 4.78], el: .08, len: .12, w: .023, h: .5, stiff: .72, lift: .25, off: .007, tipAt: .85, taper: .75 }); for (const s of [-1, 1]) h.fan(3, { az: [s * .95, s * 1.4], el: [.68, .45], len: [.1, .1], w: .017, h: .5, stiff: .76, lift: .25, off: .008, tipAt: .85, taper: .7, curl: .003 }); h.fan(5, { az: [-.8, .75], el: .78, len: [.085, .06], flow: [-.65, .65], w: .016, h: .5, stiff: .8, lift: .15, off: .006, taper: .8, tipAt: .85 }); });
    b.weight(B.head, 1); b.H(() => { b.set('cloth', k.cloth); const N = b.lo ? 2 : 4; for (let i = 0; i < N; i++) { b.set('cloth', i % 2 ? 0x3d8a8c : k.cloth); b.at(0, .162 + i * .108 / N, .012, i % 2 ? .13 : -.1, 0, i % 2 ? .12 : -.12, () => b.surf(18, 4, (u, v) => { const t = u * PI * 2, a = (v - .5) * PI, r = .013 * C(a) + (1 + .02 * S(t * 7 + i)) * (.097 - (i * 4 / N) ** 1.7 * .0052); return [C(t) * r, S(a) * .125 / N, S(t) * r * 1.17, .78 + .32 * v]; }, { closed: true, flip: true })); } b.set('cloth', k.cloth); b.surf(14, 4, (u, v) => { const t = u * PI * 2, a = v * PI / 2; return [C(t) * .078 * C(a), .238 + S(a) * .04, S(t) * .094 * C(a) + .016, .9 + .2 * v]; }, { closed: true, flip: true }); b.set('gold', Go); b.at(0, .182, -.119, -PI / 2, 0, 0, () => b.loft([[-.004, .019], [.006, .017], [.007, .011]], 8)); b.set('crystal', 0x7fe8e0, .8); b.blob(0, .182, -.127, .01, .0125, .006, 1, 0, 1); for (const [a, c, l] of [[-.55, LN, .055], [-.95, RD, .045]]) { b.set('fur', c); b.at(.07, .2, -.075, -.5, .3, a, () => b.box(0, l, 0, .003, l, .013, { tz: .5, b: .001 })); } });
    b.weight(B.ac1, .5, B.ac2, .5).set('cloth', k.cloth); b.surf(3, 7, (u, v) => [.03 + (u - .5) * .06 * (1 - v * .3) + v * .03, 1.79 - v * .4, .125 + S(v * PI * .6) * .06 + .01 * S(u * 5), .85 + .25 * u, [B.ac1, 1 - v, B.ac2, v]], { ds: true, flip: true });
  },
  magnus(b, k) {
    const BZ = 0xd09040, IR = 0x7e7670; b.body({ sh: .254, sx: .26, ch: .16, wa: .182, wd: .136, hp: .178, hd: .136, pec: .016, belly: .008, arm: 1.38, leg: 1.18, lx: .116, head: 1.16, neck: .072 }); const D = b.D, X = D.sx;
    b.leg(1, 'cloth', 0x5a4a40, { wrinkle: .0015 }).leg(-1, 'cloth', 0x5a4a40, { wrinkle: .0015 }); for (const s of [1, -1]) b.boot(s, 0x4a3226, { h: .4, k: 1.12, plate: IR, strap: BZ, cuff: 0x6a4630 });
    // Camisa arregaçada aberta, avental de forja e mão de ferro
    b.torso('skin', k.skin, { y0: 1.28 }).torso('cloth', 0xd8c4a2, { y0: .95, y1: 1.49, e: .005, g: V0(y => .03 + .62 * sst(1.3, 1.49, y)), ds: true }).torso('leather', k.cloth, { e: .016, y0: .95, y1: 1.33, g: y => [-PI / 2 - 1.2 + sst(1.12, 1.33, y) * .62, -PI / 2 + 1.2 - sst(1.12, 1.33, y) * .62], ds: true, seg: 26 }).line([[-PI / 2 - .56, 1.325], [-PI / 2, 1.32], [-PI / 2 + .56, 1.325]], .02, 'leather', k.cloth2, { e: .02 }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .54, 1.32], [-PI / 2 + s * .62, 1.4], [-PI / 2 + s * .8, 1.46]], .026, 'leather', k.cloth2, { e: .02 }).stud(-PI / 2 + s * .52, 1.318, .011, BZ, { e: .025 });
    for (const s of [1, -1]) b.arm(s, 'cloth', 0xd8c4a2, { e: .012, y0: 1.16, wrinkle: .002 }).armBand(s, 1.17, .035, 'cloth', 0xe6d6b8, .016).arm(s, 'skin', k.skin, { y1: 1.18 }); b.hand(1, 0x5a3422, { lay: 'leather', k: 1.22, cuff: 0x6a4028, cb: BZ }).hand(-1, 0x8a827a, { lay: 'metal', k: 1.32 }); b.weight(B.faL, 1).set('metal', IR); b.at(-X, .99, .005, 0, 0, 0, () => { b.loft([[-.09, .06, .064], [-.08, .07, .074], [.05, .084, .088], [.07, .076, .08]], 12); b.set('gold', BZ); b.loft([[-.02, .081, .085], [.0, .084, .088]], 12); b.set('plain', 0xff8a3a, 1); for (let i = 0; i < 3; i++) b.box(-.08, .035 - i * .034, 0, .006, .007, .03, { nb: 1 }); });
    b.skirt('leather', k.cloth, { y0: .42, gap: 0, flare: .07, e: .022, wave: .02, trim: k.cloth2, tw: .03 }).belt(0x3a2418, BZ, { e: .03, h: .026, pouch: [[-.45, .03], [-2.65, .03]], pc: 0x7a4e34 }); for (const a of [-1.0, -2.1]) { const p = b.tp(a, .9, .05); b.weight(B.hips, 1).set('wood', 0x8a5a38); b.at(p[0], .9, p[2], 0, 0, .1, () => { b.box(0, 0, 0, .009, .06, .009, { b: .004 }); b.set('metal', 0x9a928a); b.box(0, .06, 0, .026, .014, .014, { b: .005 }); }); }
    b.pauldron(-1, 'metal', 0x9a8a78, { k: 1.4, n: 2, trim: 0xc0703a, riv: BZ });
    b.hump(b => { b.set('metal', 0x6a584c); b.box(0, 1.28, .2, .135, .15, .07, { b: .03 }); b.set('plain', 0xff8a3a, 1.3); b.box(0, 1.24, .27, .075, .052, .007, { b: .004 }); b.set('metal', 0x3a3230); for (const x of [-.045, 0, .045]) b.box(x, 1.24, .278, .006, .058, .006, { nb: 1 }); b.set('metal', 0xb0623c); b.loft([[1.4, .036, .036, .085, .21], [1.64, .032, .032, .095, .23], [1.65, .044, .044, .095, .23], [1.7, .042, .042, .095, .23]], 10); });
    // Rosto: olhos verdes, barba trançada com anéis, rabo de cavalo curto
    b.face3({ skin: k.skin, eye: 0x5aa060, brow: 0x8a3614, bw: 1.35, ang: .05, arch: .004, jaw: 1.08, chin: 1.08, w: 1.02, nose: 1.1, smile: .004, beardc: 0x8a3614 }).beard(0xc05a26, { l: .017, m: .0095, chin: .9, sides: .085, n: 13, w: .019, lk: { curl: .003 } });
    b.scalp(k.hair, { front: .19, temple: .148, side: .068, nape: .0, th: .01 }).locks({ col: 0xc05a26, root: 0x7a2c10, tip: 0xec9450, seed: 27 }, h => { h.fan(10, { az: [1.2, 5.08], el: .6, len: .17, w: .027, h: .5, stiff: .82, lift: .12, off: .006, pull: (t, az) => [-S(az) * .8, -.15, 1], tipAt: 1.1, hug: .9 }); h.fan(6, { az: [-.95, .95], el: .84, len: .15, dir: [0, .75, .5], w: .024, h: .5, stiff: .7, off: .009, pull: [0, 0, 1], tipAt: 1.0, hug: .9 }); h.fan(4, { az: [PI - .3, PI + .3], el: .45, len: .17, w: .024, h: .6, stiff: .8, lift: .7, off: .02, wf: LW, tipAt: .8, taper: .7 });
      for (const s of [-1, 1]) h.braid(Array.from({ length: 9 }, (_, i) => [s * (.022 + .006 * S(i / 8 * PI)), -.045 - i * .0185, -.098 - .012 * S(i / 8 * PI)]), .019, 0, t => [B.head, 1 - t * .5, B.chest, t * .5]); });
    b.weight(B.head, .5, B.chest, .5); b.H(() => { for (const s of [-1, 1]) { b.set('gold', BZ); b.at(s * .022, -.185, -.1, 0, 0, 0, () => b.loft([[-.011, .0135], [.011, .0135]], 8)); } });
    b.weight(B.head, 1); b.H(() => { b.set('metal', IR); b.at(0, .238, -.066, .95, 0, 0, () => { b.surf(12, 7, (u, v) => { const t = lerp(PI + .1, PI * 2 - .1, u), q = curve([[0, .05, .03, -.085], [.25, .078, .052, -.055], [.7, .084, .058, .045], [1, .07, .04, .08]])(v); return [C(t) * q[1], q[3], S(t) * q[2] + .02, .85 + .25 * v]; }, { ds: true, flip: true }); b.set('gold', BZ); b.box(0, .02, -.036, .05, .021, .005, { b: .004 }); b.set('crystal', 0xffb060, .5); b.box(0, .02, -.041, .041, .013, .004, { b: .003 }); }); b.set('leather', 0x4a2e1e); b.surf(18, 2, (u, v) => { const t = u * PI * 2; return [C(t) * .1, .158 + v * .02 - .015 * clamp01(S(t)), S(t) * .118 + .012, 1]; }, { closed: true, flip: true, ds: true }); for (const s of [-1, 1]) { b.set('gold', BZ); b.at(s * .1, .17, -.012, 0, 0, PI / 2, () => b.loft([[-.008, .017], [.008, .017]], 10)); } });
  },
  rex(b, k) {
    const BR = 0xe8b850, LT = 0x74482a; b.body({ sh: .222, sx: .22, ch: .138, wa: .148, wd: .108, hp: .156, pec: .016, arm: 1.15, leg: 1.07, neck: .06 });
    b.leg(1, 'cloth', 0x7a7052, { bag: .2, wrinkle: .002 }).leg(-1, 'cloth', 0x7a7052, { bag: .2, wrinkle: .002 }); for (const s of [1, -1]) b.boot(s, 0x4a3426, { h: .3, k: 1.08, laces: 0xb0a07a, cuff: LT }).kneepad(s, 0x7a6a4a, BR); for (const s of [1, -1]) { b.weight(s > 0 ? B.thR : B.thL, 1).set('cloth', 0x6a6248); const p = b.lp(s, 0, .7, .014); b.box(p[0], .7, p[2], .012, .05, .045, { b: .008 }); }
    b.torso('skin', k.skin, { y0: 1.38 }).torso('cloth', k.cloth, { y0: .95, y1: 1.49, e: .006, g: V0(y => .03 + .5 * sst(1.38, 1.49, y)), ds: true }).torso('leather', k.cloth2, { e: .02, y0: 1.03, y1: 1.42, g: V0(y => .05 + .5 * sst(1.3, 1.42, y)), ds: true }); for (const x of [-.72, -.27, .27, .72]) { const p = b.tp(-PI / 2 + x, 1.105, .034); b.weight(...spineW(1.12)); b.at(p[0], p[1], p[2], 0, -x * .8, 0, () => { b.set('leather', LT); b.box(0, 0, 0, .026, .042, .017, { b: .008 }); b.box(0, .03, -.002, .028, .014, .019, { b: .005 }); b.set('gold', k.metal); b.box(0, .02, -.021, .005, .006, .003, { nb: 1 }); }); }
    for (const s of [1, -1]) b.arm(s, 'cloth', k.cloth, { e: .013, y0: 1.18, wrinkle: .002 }).armBand(s, 1.19, .036, 'cloth', 0x6e7a5a, .017).arm(s, 'skin', k.skin, { y1: 1.2 }).hand(s, 0x5a4430, { lay: 'leather', k: 1.08, cuff: 0x5a4430, cb: BR }); b.weight(B.uaR, 1).set('plain', 0x4a3a30); b.surf(8, 1, (u, v) => b.ap(1, lerp(-.7, .7, u), 1.08 + v * .02 + .012 * Math.abs(S(u * PI * 2)), .0012), { ds: true, flip: true });
    b.belt(0x3a2a1c, BR, { e: .022, pouch: [[-.25, .028], [2.9, .028], [1.9, .028], [1.2, .028]], pc: LT }).strap(0x5a3a22, 1, { ammo: BR, w: .026, e: .03 }).strap(0x5a3a22, -1, { ammo: BR, w: .026, e: .034 }).pauldron(-1, 'leather', LT, { k: 1.12, trim: BR, n: 2 });
    b.hump(b => { b.set('metal', 0x66745a); b.box(0, 1.2, .205, .135, .17, .07, { b: .025 }); b.set('metal', 0x4a5242); for (const y of [1.1, 1.3]) b.box(0, y, .21, .14, .012, .075, { b: .004 }); b.set('plain', 0xf0e0b0); b.box(0, 1.2, .277, .03, .03, .002, { nb: 1 }); b.set('cloth', 0xa08c64); b.at(0, 1.42, .2, 0, 0, PI / 2, () => b.loft([[-.15, .044], [-.14, .053], [.14, .053], [.15, .044]], 12)); });
    b.scarf(0xa8703a, { r: .072, tail: .09 });
    // Rosto: veterano charmoso, barba curta e chapéu de aba dobrada
    b.face3({ skin: k.skin, eye: 0x5a96b0, eg: .1, brow: 0x5a4a32, bw: 1.2, ang: .04, stubble: .5, beardc: 0x6a5638, smirk: .004, jaw: 1.07, chin: 1.06, scar: [[-.028, .062, -.052, .05]] }).beard(0x7a6444, { l: .0055, m: .0045, chin: .5 });
    b.scalp(0x6a5638, { front: .188, temple: .14, side: .068, nape: .01, th: .008 }).locks({ col: 0x8a7450, root: 0x4a3a24, tip: 0xc0a878, seed: 33 }, h => { h.fan(8, { az: [1.5, 4.78], el: .12, len: .08, w: .023, h: .5, stiff: .72, lift: .12, off: .005, tipAt: .85, taper: .75 }); for (const s of [-1, 1]) h.fan(2, { az: [s * 1.1, s * 1.35], el: [.55, .45], len: .06, w: .016, h: .5, stiff: .75, lift: .1, off: .004, tipAt: .85, taper: .7 }); h.fan(4, { az: [-.6, .5], el: .92, len: .065, flow: [-.6, .5], w: .018, h: .55, stiff: .8, lift: .35, off: .009, taper: .8, tipAt: .85 }); });
    b.cowboy(0x6a7656, 0x3a2a1c, { r: .208, curl: .0, droop: .006, pinL: .14, pinch: .1, badge: BR, lay: 'cloth', y: .178, edge: 0x4a5440 }); b.weight(B.head, 1); b.H(() => b.at(-.016, .021, -.103, -1.45, 0, .28, () => { b.set('wood', 0x7a4a2c); b.loft([[-.005, .0052], [.045, .006]], 7); b.set('gold', BR); b.loft([[.008, .0065], [.013, .0065]], 7); b.set('plain', 0xff7030, 1.4); b.loft([[.045, .0058], [.051, .0045]], 7); }));
  },
  otto(b, k) {
    const Go = k.metal, WN = 0x9a3e4c, IV = 0xf4ecdc; b.body({ sh: .184, sx: .185, ch: .116, wa: .126, wd: .096, arm: .93, leg: .96, neck: .048 });
    b.leg(1, 'cloth', 0x565060).leg(-1, 'cloth', 0x565060); for (const s of [1, -1]) { b.boot(s, 0x2e2024, { h: .15, k: .98, toe: 0x4a3438 }).limb(s * b.D.lx, [[.1, .05, .058, 0, .003, .8], [.112, .054, .062, 0, .004, 1], [.25, .058, .064, 0, .012, 1.1], [.255, .05, .056, 0, .012, .8]], 14, { wf: () => [s > 0 ? B.shR : B.shL, 1], cap: false }); }
    // Traje de gala: colete de brocado, casaca roxa de caudas e corrente de relógio
    b.torso('cloth', IV, { y1: 1.5, e: .002 }).torso('cloth', k.cloth2, { e: .011, y0: .955, y1: 1.4, g: V0(y => .02 + .6 * sst(1.26, 1.4, y)), ds: true }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.stud(-PI / 2 + s * .14, 1.01 + i * .055, .0072, Go, { e: .015 }); b.weight(...spineW(1.14)).set('gold', Go); b.tube([b.tp(-PI / 2 - .1, 1.13, .018), b.tp(-PI / 2 + .25, 1.08, .022), b.tp(-PI / 2 + .55, 1.12, .02)], .0028, 4); { const p = b.tp(-PI / 2 + .58, 1.11, .022); b.at(...p, 0, 0, 0, () => b.at(0, 0, 0, -PI / 2, 0, 0, () => { b.loft([[-.004, .017], [.004, .017]], 12); b.set('plain', 0xfff8e8, .1); b.loft([[.004, .013], [.005, .013]], 12); })); }
    for (const s of [1, -1]) b.arm(s, 'cloth', k.cloth, { e: .011, y0: .925 }).armBand(s, .95, .045, 'cloth', k.cloth2, .014).armBand(s, .973, .008, 'gold', Go, .018).armBand(s, .915, .022, 'cloth', IV, .009).hand(s, IV, { lay: 'cloth' });
    b.torso('cloth', k.cloth, { e: .022, y0: 1.0, y1: 1.485, g: V0(y => .55 + .22 * sst(1.2, 1.4, y)), ds: true }); for (const s of [1, -1]) b.line([[-PI / 2 + s * .56, 1.02], [-PI / 2 + s * .52, 1.17], [-PI / 2 + s * .62, 1.31], [-PI / 2 + s * .82, 1.45]], .046, 'cloth', WN, { e: .027, h: .006 }).stud(-PI / 2 + s * .74, 1.1, .008, Go, { e: .027 }).stud(-PI / 2 + s * .74, 1.05, .008, Go, { e: .027 });
    b.skirt('cloth', k.cloth, { y0: .34, y1: 1.03, gap: 1.35, flare: .1, wave: .04, trim: Go, tl: 'gold', tw: .016, ew: .05 }).belt(0x2e2024, Go, { e: .012, h: .016 }).collar('cloth', IV, { h: .055, r: .068, gap: .35, fl: .006 }).collar('cloth', k.cloth, { h: .06, r: .092, fl: .034, gap: .95 });
    b.weight(B.neck, .4, B.chest, .6).set('cloth', WN); b.at(0, 1.478, -.082, .2, 0, 0, () => { for (const s of [-1, 1]) { b.at(s * .027, 0, 0, 0, 0, s * .2, () => b.box(0, 0, 0, .024, .016, .009, { b: .006 })); b.at(s * .016, -.045, .002, 0, 0, s * .2, () => b.box(0, 0, 0, .014, .034, .005, { b: .003 })); } b.set('crystal', 0xffd070, .5); b.blob(0, 0, -.009, .009, .01, .006, 1, 0, 1); });
    // Mecanismo do tempo às costas
    b.hump(b => { b.set('wood', 0x6e4a5a); b.at(0, 1.28, .165, PI / 2, 0, 0, () => { b.loft([[-.04, .13], [-.03, .143], [.035, .143], [.04, .13]], 20); b.set('gold', Go); b.loft([[.035, .148], [.055, .148], [.055, .126]], 20, { cap: 'bottom' }); b.set('plain', 0xfff4dc, .35); b.loft([[.04, .126], [.043, .126]], 20); b.set('plain', 0x3a2420); ring(b.lo ? 4 : 12, a => b.at(0, .046, 0, 0, a, 0, () => b.box(.105, 0, 0, .01, .002, .0035, { nb: 1 }))); b.at(0, .049, 0, 0, .7, 0, () => b.box(.04, 0, 0, .044, .002, .0045, { nb: 1 })); b.at(0, .051, 0, 0, 2.6, 0, () => b.box(.026, 0, 0, .03, .002, .006, { nb: 1 })); }); const gear = (x, y, r, n, c) => b.at(x, y, .165, PI / 2, 0, 0, () => { b.set('gold', c); b.loft([[-.01, r], [.01, r]], 14); ring(n, a => b.at(0, 0, 0, 0, a, 0, () => b.box(r + .007, 0, 0, .012, .01, .01, { nb: 1 }))); }); gear(.145, 1.43, .054, 10, 0xc8854a); gear(-.148, 1.15, .044, 9, 0xe8c060); });
    // Rosto: cavalheiro grisalho, bigode curvado, monóculo e olhar divertido
    b.face3({ skin: k.skin, eye: 0x4a94c0, eg: .15, brow: 0xc8c4bc, bw: 1.15, ang: .03, arch: .006, smirk: .0035, smile: .0035, jaw: .98, chin: 1.0, blush: .35 }).stache(0xe4e0d8, { m: .0075, l: .044, c: .034 });
    b.scalp(0xd8d4cc, { front: .19, temple: .145, side: .07, nape: .0, th: .01 }).locks({ col: 0xe4e0d8, root: 0x8f8a94, tip: 0xffffff, seed: 37 }, h => { h.fan(9, { az: [1.4, 4.88], el: .25, len: .13, w: .025, h: .5, stiff: .74, lift: .2, off: .007, tipAt: .85, taper: .75, pull: [0, -.8, .4] }); for (const s of [-1, 1]) h.fan(3, { az: [s * .85, s * 1.4], el: [.8, .5], len: [.11, .1], w: .019, h: .55, stiff: .8, lift: .3, off: .01, tipAt: .85, taper: .7, pull: [0, -.5, .8] }); for (const s of [-1, 1]) h.fan(1, { az: [s * 1.3, s * 1.3], el: .2, len: .065, w: .014, h: .5, stiff: .8, lift: .1, off: .004, taper: .7 }); });
    b.specs(Go, { one: 1, r: .0245, t: .0028 }); b.weight(B.head, 1); b.H(() => { b.set('gold', Go); b.tube([[.06, .09, -.092], [.078, .04, -.07], [.08, -.02, -.045]], .0016, 4); b.at(.006, .186, .016, .02, 0, -.08, () => { b.brim(0, .088, .152, 0x46344f, { curl: .032, droop: .004, lay: 'cloth', edge: Go }); b.set('cloth', 0x46344f); b.surf(20, 8, (u, v) => { const t = u * PI * 2, q = curve([[0, .094, .111, 0], [.25, .092, .109, .05], [.65, .097, .114, .13], [.88, .104, .121, .166], [.94, .098, .115, .172], [1, .002, .003, .172]])(v); return [C(t) * q[1], q[3], S(t) * q[2], .86 + .22 * v]; }, { closed: true, flip: true }); b.set('leather', WN); b.surf(20, 2, (u, v) => { const t = u * PI * 2; return [C(t) * .0965, .003 + v * .032, S(t) * .1135, 1]; }, { closed: true, flip: true }); b.at(.07, .04, -.084, -PI / 2, 0, -.7, () => { b.set('gold', Go); b.loft([[-.004, .025], [.006, .025]], 12); ring(b.lo ? 0 : 9, a => b.at(0, .001, 0, 0, a, 0, () => b.box(.028, 0, 0, .006, .005, .005, { nb: 1 }))); b.set('metal', 0x6a4a3a); b.loft([[.006, .011], [.011, .009]], 8); }); }); });
  },
};
// Tropas de cada facção: Solária (cobre e laranja, elmo de aba e óculos) e Umbra (roxo, turbante e véu)
const troop = (type, team) => b => {
  const c = team ? 0x7b4a98 : 0xd0803a, c2 = team ? 0x41305a : 0x5a4636, m = team ? 0xa490b4 : 0xd8a558, sk = [0xc98f66, 0x8a5a3c, 0xe0ab82][team + (type === 'ranged' ? 1 : 0)], big = type === 'melee', fem = type === 'support'; b.body(big ? { sh: .222, sx: .22, ch: .14, wa: .152, arm: 1.14, leg: 1.06 } : fem ? { fem: 1 } : { wa: .13 }); const D = b.D;
  b.leg(1, 'cloth', c2).leg(-1, 'cloth', c2); for (const s of [1, -1]) b.boot(s, 0x4a3224, { h: .34 }); b.torso('cloth', c, { y1: 1.5, y0: 1.0 }); for (const s of [1, -1]) b.arm(s, 'cloth', c, { e: .008 }).hand(s, 0x5a3a26, { lay: 'leather' }); if (big) { b.torso('metal', m, { e: .02, y0: 1.1, y1: 1.44, nohem: 1 }); for (const s of [1, -1]) b.pauldron(s, 'metal', m, { k: 1.1 }); } else b.torso('leather', 0x7a5038, { e: .013, y0: 1.02, y1: 1.36, nohem: 1 }); b.skirt('cloth', c, { y0: .6, gap: .8, flare: .08, trim: m, tl: 'gold', tw: .03, te: 0 }).belt(0x3a2418, 0, { e: .02 }).scarf(team ? 0xc8a0e8 : 0xf0d090, { one: 1 });
  b.face3({ skin: sk, brow: 0x2a1a12, eye: team ? 0x9a60e0 : 0x6a8a4a, noEars: 1, noneck: 1, ...(fem ? { lipc: 0xb0605a } : {}) }).scalp(0x2b1b14, { th: .008, nape: -.02 }); b.weight(B.head, 1);
  if (fem) b.hump(b => { b.set('crystal', 0x8ff0b0, .7); b.at(0, 1.18, .17, 0, 0, 0, () => { b.loft([[0, .05], [.03, .064], [.2, .064], [.24, .034]], 10); b.set('gold', m); b.loft([[.09, .068], [.12, .068]], 10); }); });
  if (team) b.veil(0x6a4088).H(() => { b.set('cloth', c); for (let i = 0; i < 2; i++) b.at(0, .172 + i * .052, .012, i ? .12 : -.08, 0, 0, () => b.surf(16, 5, (u, v) => { const t = u * PI * 2, a = (v - .5) * PI, r = .016 * C(a) + .096 - i * .022; return [C(t) * r, S(a) * .032, S(t) * r * 1.17, .78 + .32 * v]; }, { closed: true, flip: true })); b.set('cloth', 0x8a5aa8); b.loft([[.21, .078, .094, 0, .014], [.262, .03, .04, 0, .014]], 9); b.set('crystal', 0xc890ff, .8); b.blob(0, .176, -.122, .013, .017, .008, 1, 0, 0); });
  else { b.H(() => { b.set('metal', m); b.at(0, .17, .012, .02, 0, 0, () => { b.brim(0, .09, .15, m, { lay: 'metal', curl: 0, droop: .02 }); b.set('metal', m); b.loft([[0, .1, .118], [.05, .094, .112], [.09, .06, .075], [.105, .01, .012]], 11, { cap: false }); b.set('gold', 0xe0b060); b.box(0, .085, 0, .011, .034, .1, { nb: 1 }); }); }); if (type !== 'support') b.goggles(0xe0a848, 0xffc060, .162, -.112, .3, { r: .102, rz: .119 }); }
};
for (const t of ['melee', 'ranged', 'support']) for (const s of [0, 1]) K[t + s] = troop(t, s);
// Civis de Solária para o menu e a cidade
const civ = (seed, fem) => b => { const cs = [0xa84652, 0x3f7f84, 0xd8a855, 0x7f8f5a, 0x8c5698, 0xbc6236, 0x6a7c94], a = cs[seed % 7], c = cs[(seed * 3 + 2) % 7], sk = [0xc98f66, 0x8a5a3c, 0xe0ab82, 0x6a432e][seed % 4], h = [0x2b1b14, 0x7a3a1f, 0xc0a060, 0x1a1412][(seed * 5) % 4]; b.body(fem ? { fem: 1 } : {}); b.leg(1, 'cloth', 0x5a4e42).leg(-1, 'cloth', 0x5a4e42).boot(1, 0x5a3a28, { h: .26 }).boot(-1, 0x5a3a28, { h: .26 }).torso('cloth', 0xe8dabc, { y1: 1.5 }).torso('cloth', a, { e: .017, y0: .97, y1: 1.4, g: V0(y => .05 + .5 * sst(1.2, 1.4, y)), ds: true }); for (const s of [1, -1]) b.arm(s, 'cloth', fem ? a : 0xe8dabc, { e: .01, y0: .92 }).hand(s, sk); if (fem) b.skirt('cloth', c, { y0: .12, gap: 0, flare: .19, wave: .05, trim: a }); b.belt(0x3a2418, 0).face3({ skin: sk, brow: h, eye: [0x5a3a20, 0x4a7a5a, 0x4a7090][seed % 3], ...(fem ? { lipc: 0xb8605a } : { stubble: .6, beardc: h }) }).scalp(h, { nape: fem ? -.02 : 0, th: .012 }).locks({ col: h, seed: seed + 40 }, q => { if (fem) { q.fan(12, { az: [1.1, 5.18], el: .6, len: .26, w: .028, stiff: .65, lift: .15, off: .006, wf: LW }); for (const s of [-1, 1]) q.fan(4, { az: [s * .1, s * .9], el: 1.0, len: .15, flow: [s * .9, s * .3], w: .02, stiff: .82, lift: .3, off: .01 }); } else q.fan(9, { az: [1.4, 4.88], el: .3, len: .1, w: .024, stiff: .72, off: .005 }); }); if (!fem) b.cowboy(c, 0x2a1a14, { r: .19 }); };
for (let i = 0; i < 6; i++) K['civ' + i] = civ(i + 1, i % 2);


export const SCALE = { silas: 1.02, vera: .94, atlas: 1.12, luna: .97, elias: 1.01, rose: .99, brutus: 1.07, nyx: .98, dante: 1.05, aurora: .99, crow: 1.05, kai: 1.01, magnus: 1.08, iris: .98, rex: 1.05, otto: .99, kdoze: .98 };
// Poente: pigmentos de tecido, couro e metal sobre o sombreado original.
// A geometria é construída separadamente, sem tocar nas cores da versão clássica.
function dyeSunset(b, colors) {
  const [red, plum, amber] = colors.map(c => new T.Color(c));
  const pigments = { [L.cloth]: red, [L.leather]: plum, [L.metal]: amber, [L.gold]: amber, [L.wood]: red };
  for (let i = 0; i < b.c.length; i += 3) {
    const pigment = pigments[b.a[i]];
    if (!pigment) continue;
    const light = .22 + Math.sqrt(Math.max(b.c[i], b.c[i + 1], b.c[i + 2]));
    b.c[i] = b.c[i] * .16 + pigment.r * light;
    b.c[i + 1] = b.c[i + 1] * .16 + pigment.g * light;
    b.c[i + 2] = b.c[i + 2] * .16 + pigment.b * light;
  }
}

const cache = new Map();
// id terminado em "~" pede a versão leve do mesmo personagem, usada à distância
export function charGeo(id, look = {}, weapon = id, skinId = 'classic') {
  const far = id.endsWith('~'), nm = far ? id.slice(0, -1) : id;
  const skin = skinFor(nm, skinId);
  if (far) weapon = nm;
  const key = [id, weapon, skin?.id].join(':');
  if (cache.has(key)) return cache.get(key);

  const b = new CB({});
  b.lo = far || /\d$/.test(id);
  K[nm](b, look, skin?.id);
  const D = b.D, n0 = b.p.length;
  b.us = 3;
  b.weight(B.wpR, 1);
  (WEAPON[weapon] || WEAPON[nm.replace(/\d/, '')] || WEAPON.none)(b, skin?.id);
  if (skin?.id === 'sunset') dyeSunset(b, skin.colors);
  // As armas são modeladas na origem; desloca cada vértice para o repouso do seu osso
  for (let i = n0 / 3; i < b.p.length / 3; i++) { const k = b.sk[i][0], r = REST[k]; b.p[i * 3] += r[0]; b.p[i * 3 + 1] += r[1]; b.p[i * 3 + 2] += r[2]; } const g = b.geo(); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 2.4); g.userData.D = D; g.userData.skinId = skin?.id; cache.set(key, g); return g;
}
export function makeSkeleton(D) { const R = restOf(D), bones = R.map(() => new T.Bone()); PARENT.forEach((p, i) => { const r = R[i], q = p >= 0 ? R[p] : [0, 0, 0]; bones[i].position.set(r[0] - q[0], r[1] - q[1], r[2] - q[2]); if (p >= 0) bones[p].add(bones[i]); }); return bones; }
export function makeChar(id, look, mat, weapon, skinId) { const g = charGeo(id, look, weapon, skinId), m = new T.SkinnedMesh(g, mat), bones = makeSkeleton(g.userData.D); m.add(bones[0]); bones[0].updateMatrixWorld(true); m.bind(new T.Skeleton(bones), new T.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = true; m.userData.bones = bones; return m; }
export { L };
