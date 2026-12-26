// Maré Solar — peças exclusivas da Kdoze sobre o esqueleto original.
import { B, spineW, mixW, curve, lerp, sst, PI, C, S, ring } from './figure.js';
import { summerPalette } from '../data/skins.js';

const { violet, lilac, pearl, plum, ink, silver } = summerPalette;
const front = -PI / 2, back = PI / 2;

// Hibisco com pétalas sobrepostas e estames prateados.
function hibiscus(b) {
  ring(5, a => b.at(0, 0, 0, 0, 0, a, () => {
    b.set('cloth', lilac);
    b.loft([[0, .003, .003], [.022, .017, .005, .002, -.005],
      [.034, .018, .005, .007, -.012], [.043, .011, .003, .011, -.012],
      [.046, .002, .001, .012, -.01]], 10);
  }));
  b.set('metal', silver).blob(0, 0, -.01, .013, .013, .009, 1, 0, 1);
  if (!b.lo) ring(5, a => {
    b.set('plain', pearl);
    b.tube([[0, 0, -.014], [.01 * C(a), .01 * S(a), -.027]], .0013, 5);
    b.set('metal', silver).blob(.01 * C(a), .01 * S(a), -.027, .003, .003, .003, 1, 0, 0);
  });
}

function swimTop(b, skin) {
  // Cada faixa começa na borda da anterior, inclusive na malha distante.
  const profile = curve([[0, 1.335], [.35, 1.38], [.7, 1.396], [1.45, 1.327],
    [2.1, 1.296], [PI, 1.281]]);
  const band = (lay, color, n, edge) => {
    b.set(lay, color);
    b.surf(b.lo ? 24 : 48, n, (u, v) => {
      const a = (2 * u - 1) * PI, top = profile(Math.abs(a))[1];
      const [y, e] = edge(top, v);
      return [...b.tp(front + a, y, e), .94 + .06 * v, spineW(y)];
    }, { raw: true, closed: true, flip: true });
  };
  band('skin', skin, 6, (_, v) => [lerp(.993, 1.222, v), 0]);
  band('cloth', ink, 2, (_, v) => [1.222 + .012 * v, .007 * v]);
  band('cloth', pearl, 1, (_, v) => [1.234 + .01 * v, .007]);
  band('cloth', violet, b.lo ? 5 : 10, (top, v) => [lerp(1.244, top - .009, v), .007]);
  band('cloth', silver, 1, (top, v) => [top - .009 + .009 * v, .007]);
  band('cloth', pearl, 1, (top, v) => [top, .007 * (1 - v)]);
  const neck = [1.411, 1.443, 1.468, 1.503, 1.535];
  band('skin', skin, 9, (top, v) => {
    const i = Math.round(v * 9);
    return [i < 5 ? lerp(top, neck[0], i / 5) : neck[i - 5], 0];
  });
  for (const s of [-1, 1]) {
    const f = a => front + s * a, r = a => back + s * a;
    b.line([[f(.68), 1.388], [f(.48), 1.437], [f(.55), 1.48], [f(1.54), 1.508]],
      .022, 'cloth', violet, { e: .008, n: 24 });
    b.line([[r(.93), 1.295], [r(.39), 1.352], [r(-.17), 1.405], [r(-.49), 1.461], [r(-1.6), 1.508]],
      .019, 'cloth', violet, { e: .008 + s * .002, n: 30 });
    b.line([[f(.13), 1.26], [f(.62), 1.287], [f(1.03), 1.312], [f(1.43), 1.32]],
      .011, 'cloth', silver, { e: .011 });
    b.stud(f(.68), 1.39, .01, silver, { e: .012 });
  }
  b.stud(front, 1.33, .017, silver, { e: .012 });
  b.stud(back, 1.391, .023, silver, { e: .014 });
  b.stud(back, 1.391, .014, plum, { e: .021, lay: 'crystal', glow: .45 });
}

// Canga aberta na perna direita. As listras da barra acompanham as pregas.
function wrap(b) {
  const panel = (color, start, end, rows) => {
    b.set('cloth', color);
    b.surf(b.lo ? 15 : 32, rows, (u, t) => {
      const v = lerp(start, end, t), a = lerp(-.73 + v * .75, PI * 1.5 - .76 * v, u);
      const hem = .58 + .35 * u ** 3 + .16 * (1 - u) ** 4 + .02 * S(PI * 5 * u);
      const y = lerp(1.016 + .023 * C(a), hem, v);
      const p = b.tp(a, Math.max(.91, y), .021 + v * (.068 + .009 * S(a * 10 + v)));
      const w = sst(0, .63, v), side = C(a) > 0 ? B.cfR : B.cfL, rear = sst(-.3, .55, S(a));
      return [p[0], y, p[2] + .022 * v, .97 + .13 * S(a * 10 + v),
        [B.hips, 1 - w, B.cb1, w * rear, side, w * (1 - rear)]];
    }, { raw: true, ds: true, flip: true });
  };
  panel(plum, 0, .78, b.lo ? 4 : 7);
  panel(pearl, .78, .84, 1);
  panel(lilac, .84, .94, 1);
  panel(silver, .94, 1, 1);
  b.weight(B.hips, 1);
  b.at(.122, 1.02, -.092, 0, -.65, .15, () => {
    for (const s of [-1, 1]) {
      b.set('cloth', plum);
      b.at(0, 0, 0, 0, 0, s * .29, () => b.loft([[-.13 + s * .026, .002, .003, 0, -.02],
        [-.096 + s * .026, .022, .006, 0, -.017], [0, .012, .008]], 7));
    }
    hibiscus(b);
  });
}

// Seções do calcanhar até a base dos dedos, no eixo -Z.
// Cada linha indica distância, meia largura, altura da planta e do peito do pé.
const ankle = .128;
const instep = curve([
  [-.055, 0, .042, .042], [-.046, .022, .009, .074], [-.029, .031, .001, .088],
  [0, .032, .001, .103], [.035, .031, .005, .085], [.072, .036, .003, .062],
  [.104, .044, .001, .046], [.124, .042, .002, .036], [.139, .032, .006, .029],
  [.15, 0, .016, .016],
]);
function bareFoot(b, side, skin) {
  const x = side * b.D.lx, foot = side > 0 ? B.ftR : B.ftL, shin = side > 0 ? B.shR : B.shL;
  // A transição entre perna e pé acompanha a rotação do tornozelo.
  b.set('skin', skin);
  b.surf(b.lo ? 5 : 9, 4, (u, v) => {
    const y = lerp(.045, ankle, v), angle = 2 * PI * u - PI / 2;
    const p = b.lp(side, angle, y, -.01 * (1 - v) ** 2);
    return [...p, .78, mixW(foot, shin, sst(.065, ankle, y))];
  }, { raw: true, closed: true, flip: side > 0 });
  b.weight(foot, 1);
  b.surf(b.lo ? 8 : 16, b.lo ? 10 : 20, (u, v) => {
    const z = lerp(-.055, .15, v), [, width, sole, top] = instep(z);
    const a = 2 * PI * u, up = S(a), inner = Math.max(0, -side * C(a));
    const arch = .014 * inner * Math.exp(-(((z - .045) / .04) ** 2));
    const h = up < 0 ? -Math.sqrt(-up) : up;
    return [x + width * C(a), lerp(sole + arch, top, .5 + .5 * h), -z, .86 + .14 * up];
  }, { raw: true, closed: true, flip: true });
  // O hálux fica na borda interna de cada pé.
  for (const [offset, radius, length] of [
    [-.032, .012, .027], [-.011, .0095, .026], [.007, .009, .023],
    [.023, .008, .02], [.037, .007, .016],
  ]) {
    b.blob(x + side * offset, radius + .003, -.113 - length, radius, radius, length, 1, 0, 1, { smooth: 1 });
  }
}

export function summerOutfit(b, k) {
  swimTop(b, k.skin);
  b.torso('cloth', ink, { y0: .84, y1: 1.017, e: .006 });
  for (const s of [-1, 1]) {
    b.arm(s, 'skin', k.skin, { y1: 1.459 }).hand(s, k.skin);
    b.armBand(s, .935, .026, 'cloth', s > 0 ? plum : violet, .006)
      .armBand(s, .961, .011, 'metal', silver, .005);
    b.leg(s, 'skin', k.skin, { y0: ankle, y1: .803, nopelvis: 1 });
    b.leg(s, 'cloth', ink, { y0: .786, y1: .965, e: .006, nopelvis: 1 });
    b.legBand(s, .796, .02, 'cloth', plum, .012);
    bareFoot(b, s, k.skin);
  }
  b.belt(plum, 0, { y: 1.01, h: .02, tilt: .021, e: .013 });
  wrap(b);
  // Colar de pérolas intercaladas com contas de ametista.
  b.weight(B.neck, 1);
  ring(b.lo ? 14 : 22, (a, i) => {
    b.set(i % 3 ? 'plain' : 'crystal', i % 3 ? pearl : plum);
    b.blob(.047 * C(a), 1.528 + .006 * S(a), .008 + .047 * S(a), .007, .007, .007, 1, 0, 0);
  });
  b.weight(B.head, 1);
  b.H(() => b.at(.089, .154, -.077, -.25, -.6, -.3, () => hibiscus(b)));
}
