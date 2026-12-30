// Figurinos de verão sobre o esqueleto de cada agente.
import { B, spineW, mixW, curve, lerp, sst, PI, C, S, ring } from './figure.js';
import { summerPalette, lunarPalette } from '../data/skins.js';

const { violet, lilac, pearl, plum, ink, silver } = summerPalette;
const { night, iris, moon } = lunarPalette;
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

// O último anel do quadril e o primeiro do tronco compartilham as subdivisões.
const solarTop = {
  start: .993, segments: 48, base: ink, trim: pearl, fabric: violet, edge: silver,
  neckline: curve([[0, 1.335], [.35, 1.38], [.7, 1.396], [1.45, 1.327], [2.1, 1.296], [PI, 1.281]]),
};
const lunarTop = {
  start: 1.024, segments: 64, base: night, trim: moon, fabric: iris, edge: night,
  neckline: curve([[0, 1.31], [.32, 1.367], [.63, 1.393], [1.18, 1.316], [1.65, 1.29], [PI, 1.276]]),
};
function swimTop(b, skin, { start, segments, base, trim, fabric, edge, neckline }) {
  // Cada faixa começa na borda da anterior, inclusive na malha distante.
  const band = (lay, color, n, border) => {
    b.set(lay, color);
    b.surf(b.lo ? segments / 2 : segments, n, (u, v) => {
      const a = (2 * u - 1) * PI, top = neckline(Math.abs(a))[1];
      const [y, e] = border(top, v);
      return [...b.tp(front + a, y, e), .94 + .06 * v, spineW(y)];
    }, { raw: true, closed: true, flip: true });
  };
  band('skin', skin, 6, (_, v) => [lerp(start, 1.222, v), 0]);
  band('cloth', base, 2, (_, v) => [1.222 + .012 * v, .007 * v]);
  band('cloth', trim, 1, (_, v) => [1.234 + .01 * v, .007]);
  band('cloth', fabric, b.lo ? 5 : 10, (top, v) => [lerp(1.244, top - .009, v), .007]);
  band('cloth', edge, 1, (top, v) => [top - .009 + .009 * v, .007]);
  band('cloth', trim, 1, (top, v) => [top, .007 * (1 - v)]);
  const neck = [1.411, 1.443, 1.468, 1.503, 1.535];
  band('skin', skin, 9, (top, v) => {
    const i = Math.round(v * 9);
    return [i < 5 ? lerp(top, neck[0], i / 5) : neck[i - 5], 0];
  });
}

function solarStraps(b) {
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
function bareFoot(b, side, skin, segments = b.lo ? 5 : 9) {
  const x = side * b.D.lx, foot = side > 0 ? B.ftR : B.ftL, shin = side > 0 ? B.shR : B.shL;
  // A transição entre perna e pé acompanha a rotação do tornozelo.
  b.set('skin', skin);
  b.surf(segments, 4, (u, v) => {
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
  swimTop(b, k.skin, solarTop);
  solarStraps(b);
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

// Maré Lunar — alças finas e lua crescente bordada no centro do top.
function lunarStraps(b) {
  for (const s of [-1, 1]) {
    const f = a => front + s * a, r = a => back - s * a;
    for (const strap of [
      [[f(.62), 1.385], [f(.64), 1.423], [f(.85), 1.463], [f(1.58), 1.489]],
      [[r(.82), 1.267], [r(.68), 1.361], [r(.66), 1.43], [r(.92), 1.466], [r(1.55), 1.489]],
    ]) {
      b.line(strap, .017, 'cloth', night, { e: .006, n: 27 });
      if (!b.lo) b.line(strap, .005, 'cloth', moon, { e: .01, n: 27 });
    }
    b.line([[f(.21), 1.265], [f(.55), 1.276], [f(1.08), 1.3], [f(1.5), 1.29]],
      .009, 'cloth', moon, { e: .011 });
  }
  b.set('cloth', moon);
  b.surf(16, 1, (u, v) => {
    const a = lerp(.14, PI - .14, u), y = 1.305 - S(a) * (.034 - .014 * v);
    return [...b.tp(front + .19 * C(a), y, .013), 1, spineW(y)];
  }, { ds: true });
}

// Seção que une a coxa ao quadril e ao fundo do biquíni.
// Os pesos também são compartilhados para a costura não abrir durante a corrida.
const opening = curve([
  [0, .031, .814, -.056], [.125, .082, .854, -.099], [.25, .157, .895, -.074],
  [.375, .182, .906, .005], [.5, .153, .884, .095], [.625, .086, .838, .114],
  [.75, .023, .814, .071], [.875, .012, .808, .005], [1, .031, .814, -.056],
]);
// Fração descoberta entre a perna e o cós, do centro da frente às costas.
const cut = curve([
  [.125, 0], [.25, .28], [.375, .63], [.5, .79], [.625, .84],
  [.75, .86], [.8125, .83], [.875, .72], [.90625, .54], [.9375, 0],
]);
function lunarBottom(b, side, skin) {
  const n = lunarTop.segments / (b.lo ? 4 : 2), thigh = side > 0 ? B.thR : B.thL;
  const opts = { raw: true, flip: side > 0 };
  const edge = u => {
    const [, x, y, z] = opening(u);
    return [side * x, y, z];
  };
  const weight = (x, y) => {
    if (y >= .93) return spineW(y);
    const hip = lerp(.808, .93, sst(0, .08, Math.abs(x)));
    return mixW(thigh, B.hips, sst(.725, hip, y));
  };
  b.set('skin', skin);
  b.surf(n, b.lo ? 8 : 16, (u, v) => {
    const seam = edge((u + .125) % 1);
    const y = v < .75 ? lerp(ankle, .69, v / .75) : lerp(.69, seam[1], (v - .75) * 4);
    const p = b.lp(side, front + 2 * PI * u, y), t = sst(.67, seam[1], y);
    const x = lerp(p[0], seam[0], t), z = lerp(p[2], seam[2], t);
    const w = y < .55 ? mixW(thigh + 1, thigh, (y - .45) / .1) : weight(x, y);
    return [x, y, z, .76 + .24 * v, w];
  }, { ...opts, closed: true });
  bareFoot(b, side, skin, n);

  // Fundo entre as pernas. As duas metades se encontram no eixo central.
  b.set('cloth', night);
  b.surf(n / 4, n / 8, (u, v) => {
    const [x, y, z] = edge(.75 + u * .25), a = x * (1 - v);
    return [a, y, z, .82, weight(a, y)];
  }, opts);
  // Uma superfície contínua do quadril até o cós mantém o recorte em V
  // alinhado ao corpo nas duas versões da malha.
  const waist = a => .96 + .053 * C(a) ** 2 + .013 * S(a);
  const point = (u, t) => {
    const a = front + PI * u, [x0, y0, z0] = edge(Math.min(.75, Math.max(0, u - .125)));
    const x1 = x0 * Math.min(1, u * 8, (1 - u) * 8), y = lerp(y0, waist(a), t);
    const p = b.tp(a, y, .004), f = sst(0, 1, t);
    const x = lerp(x1, side * p[0], f);
    const z = lerp(z0, p[2], f) + .023 * S(t * PI) * S(a);
    return [x, y, z, .92 + .08 * t, weight(x, y)];
  };
  // A troca dos eixos espelha também as diagonais dos triângulos.
  const half = (cols, rows, fn) => {
    if (side < 0) b.surf(cols, rows, fn, { raw: true });
    else b.surf(rows, cols, (u, v) => fn(v, u), { raw: true });
  };
  b.set('skin', skin);
  const first = .125, last = .9375;
  half(n * (last - first), b.lo ? 4 : 8, (u, v) => {
    const q = lerp(first, last, u);
    return point(q, cut(q)[1] * v);
  });
  const panel = (color, from, to, rows) => {
    b.set('cloth', color);
    half(n, rows, (u, v) => point(u, lerp(cut(u)[1], 1, lerp(from, to, v))));
  };
  panel(night, 0, .11, 1);
  panel(iris, .11, .8, b.lo ? 3 : 6);
  panel(moon, .8, .87, 1);
  panel(night, .87, 1, 1);
  b.set('skin', skin);
  half(n, 3, (u, v) => {
    const a = front + PI * u, y = lerp(waist(a), lunarTop.start, v);
    const p = b.tp(a, y, .004 * (1 - v));
    return [side * p[0], y, p[2], .94, spineW(y)];
  });
}

export function lunarOutfit(b, k) {
  swimTop(b, k.skin, lunarTop);
  lunarStraps(b);
  for (const s of [-1, 1]) {
    b.arm(s, 'skin', k.skin, { y1: 1.459 }).hand(s, k.skin);
    lunarBottom(b, s, k.skin);
  }
}
