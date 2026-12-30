// Figurinos de verão sobre o esqueleto de cada agente.
import { B, spineW, mixW, curve, lerp, sst, gs, PI, C, S, ring } from './figure.js';
import { summerPalette, summerSkins } from '../data/skins.js';

const { violet, lilac, pearl, plum, ink, silver } = summerPalette;
const front = -PI / 2, back = PI / 2;

// Hibisco com pétalas sobrepostas e estames prateados.
function hibiscus(b, petals = lilac, center = silver) {
  ring(5, a => b.at(0, 0, 0, 0, 0, a, () => {
    b.set('cloth', petals);
    b.loft([[0, .003, .003], [.022, .017, .005, .002, -.005],
      [.034, .018, .005, .007, -.012], [.043, .011, .003, .011, -.012],
      [.046, .002, .001, .012, -.01]], 10);
  }));
  b.set('metal', center).blob(0, 0, -.01, .013, .013, .009, 1, 0, 1);
  if (!b.lo) ring(5, a => {
    b.set('plain', pearl);
    b.tube([[0, 0, -.014], [.01 * C(a), .01 * S(a), -.027]], .0013, 5);
    b.set('metal', silver).blob(.01 * C(a), .01 * S(a), -.027, .003, .003, .003, 1, 0, 0);
  });
}

// As metades do quadril compartilham o primeiro anel do tronco.
const start = 1.07;
const segments = b => b.lo ? 32 : 64;

// Ângulo a partir da frente, borda inferior, borda superior. As duas bordas
// desenham cada bojo e se aproximam para formar o cordão nas costas.
// O topo de cada bojo coincide com um vértice nos dois níveis de detalhe.
// Assim a alça sempre começa sobre o tecido.
const trianglePeak = 3 * PI / 16, halterPeak = PI / 8, sportPeak = PI / 4;
const triangle = curve([
  [0, 1.271, 1.282], [.18, 1.269, 1.288], [.36, 1.265, 1.333],
  [trianglePeak, 1.262, 1.378], [.82, 1.266, 1.314], [1.04, 1.269, 1.283],
  [1.34, 1.27, 1.281], [1.72, 1.267, 1.278], [PI, 1.26, 1.271],
]);
const halter = curve([
  [0, 1.269, 1.281], [.15, 1.267, 1.301], [.26, 1.264, 1.352],
  [halterPeak, 1.261, 1.396], [.65, 1.262, 1.364], [.87, 1.266, 1.308],
  [1.06, 1.269, 1.288],
  [1.45, 1.27, 1.282], [1.88, 1.265, 1.277], [PI, 1.258, 1.27],
]);
const sport = curve([
  [0, 1.242, 1.305], [.38, 1.244, 1.343], [sportPeak, 1.247, 1.373],
  [1.32, 1.251, 1.32], [1.78, 1.248, 1.292], [PI, 1.238, 1.276],
]);
const tops = {
  vera:   { shape: sport, peak: sportPeak, cross: true },
  luna:   { shape: triangle, peak: trianglePeak },
  rose:   { shape: halter, peak: halterPeak },
  nyx:    { shape: triangle, peak: trianglePeak, cross: true },
  aurora: { shape: halter, peak: halterPeak },
  iris:   { shape: triangle, peak: trianglePeak },
  kdoze:  { shape: triangle, peak: trianglePeak, cross: true },
};
function swimTop(b, skin, id) {
  const { fabric, trim, base } = summerSkins[id], { shape, peak, cross } = tops[id];
  const sporty = shape === sport;
  // A pele termina exatamente onde começa o tecido, mesmo ao trocar de malha.
  const band = (lay, color, rows, border) => {
    b.set(lay, color);
    b.surf(segments(b), rows, (u, v) => {
      const a = (2 * u - 1) * PI, [, low, top] = shape(Math.abs(a));
      const [y, e] = border(low, top, v);
      return [...b.tp(front + a, y, e), .94 + .06 * v, spineW(y)];
    }, { raw: true, closed: true, flip: true });
  };
  const hem = .0025, depth = .003;
  band('skin', skin, 8, (low, _, v) => [lerp(start, low, v), 0]);
  band('cloth', base, 1, (low, _, v) => [low + hem * v, depth * v]);
  band('cloth', trim, 1, (low, _, v) => [low + hem * (1 + v), depth]);
  band('cloth', fabric, b.lo ? 5 : 10, (low, top, v) => [lerp(low + 2 * hem, top - hem, v), depth]);
  band('cloth', base, 1, (_, top, v) => [top - hem * (1 - v), depth]);
  band('cloth', trim, 1, (_, top, v) => [top, depth * (1 - v)]);
  const neck = [1.415, 1.443, 1.468, 1.503, 1.535];
  band('skin', skin, 10, (_, top, v) => {
    const i = Math.round(v * 10);
    return [i < 6 ? lerp(top, neck[0], i / 6) : neck[i - 6], 0];
  });

  // Alças inteiras, cruzadas ou amarradas na nuca.
  const width = sporty ? .015 : .0065;
  const anchor = a => shape(PI - a)[1] + .005;
  for (const s of [-1, 1]) {
    const f = a => front + s * a, r = a => back - s * a;
    const top = shape(peak)[2], neckTie = shape === halter;
    const path = neckTie
      ? [[f(peak), top - .005], [f(.39), 1.455], [f(.63), 1.494], [f(1.5), 1.52], [f(2.45), 1.526], [f(PI), 1.531]]
      : [[f(peak), top - .007], [f(.63), 1.435], [f(.88), 1.465], [f(1.58), 1.489]];
    const strap = (points, e) => {
      b.line(points, width, 'cloth', base, { e, n: 32 });
      if (!b.lo) b.line(points, width * .36, 'cloth', trim, { e: e + .0025, n: 32 });
    };
    strap(path, .0045);
    if (cross) strap([[r(-.85), anchor(.85)], [r(-.42), 1.337], [r(.08), 1.407],
      [r(.67), 1.465], [r(1.56), 1.489]], .007 + .002 * s);
    else if (!neckTie) strap([[r(.82), anchor(.82)], [r(.68), 1.361],
      [r(.66), 1.43], [r(.92), 1.466], [r(1.56), 1.489]], .006);
    if (!b.lo) b.stud(f(peak), top - .004, .0055, trim, { e: .006 });
  }
}

// Canga aberta na perna direita. As listras da barra acompanham as pregas.
function wrap(b) {
  const panel = (color, start, end, rows) => {
    b.set('cloth', color);
    b.surf(b.lo ? 15 : 32, rows, (u, t) => {
      const v = lerp(start, end, t), a = lerp(-.73 + v * .75, PI * 1.5 - .76 * v, u);
      const hem = .69 + .25 * u ** 3 + .13 * (1 - u) ** 4 + .02 * S(PI * 5 * u);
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

// Do tornozelo aos dedos, as seções giram da horizontal para a vertical.
// Cada anel guarda meia largura e os pares (altura, avanço em -Z) do dorso
// e da planta. A parte de trás contorna o calcanhar antes de tocar o chão.
const ankle = .128;
const footProfile = [
  [.028, .109, .034, .103, -.04],
  [.029, .091, .039, .08, -.041],
  [.03, .078, .048, .061, -.048],
  [.031, .068, .06, .04, -.054],
  [.031, .061, .073, .02, -.051],
  [.032, .055, .084, .006, -.04],
  [.033, .05, .095, .001, -.021],
  [.035, .046, .105, .002, .004],
  [.037, .043, .114, .005, .033],
  [.04, .039, .121, .004, .061],
  [.043, .034, .127, .001, .088],
  [.045, .029, .133, .001, .106],
  [.045, .025, .138, .002, .119],
  [.042, .02, .141, .004, .131],
  [.031, .016, .143, .007, .14],
  [0, .012, .144, .012, .144],
];
// Posição lateral, raio, base e ponta. O hálux fica na borda interna.
const toes = [
  [-.032, .013, .116, .18], [-.009, .0097, .119, .177], [.009, .0086, .116, .17],
  [.025, .0076, .109, .161], [.0385, .0068, .102, .15],
];
const toeProfile = curve([
  [0, 0, 1.17, 1.17], [.24, 1.12, 2.25, .32], [.44, 1, 2.07, .24],
  [.59, .94, 1.84, .18], [.76, .96, 1.8, .08], [.9, .84, 1.66, .18],
  [.97, .58, 1.48, .38], [1, 0, .98, .98],
]);
function bareFoot(b, side, skin, count, id) {
  const foot = side > 0 ? B.ftR : B.ftL, shin = side > 0 ? B.shR : B.shL;
  const rows = footProfile.length;
  b.set('skin', skin);
  b.surf(count, b.lo ? rows / 2 : rows, (u, v) => {
    const a = 2 * PI * u, across = S(a), up = C(a);
    // Reutiliza o último anel da perna, inclusive os pesos da animação.
    if (!v) return [...b.lp(side, a + front, ankle), .78, [shin, 1]];
    const [width, yTop, zTop, yBase, zBase] = footProfile[Math.round(v * rows) - 1];
    // A base dos dedos recua e desce em direção à borda externa do pé.
    const slope = across * (width / .045) * sst(.075, .14, zTop);
    const z = lerp(zBase, zTop, .5 + .5 * up) - .012 * slope;
    const h = up < 0 ? up * (1.5 + .5 * up) : up;
    const y = lerp(yBase, yTop - .006 * slope, .5 + .5 * h);
    const arch = gs(z, .052, .042) * Math.max(0, -across) * sst(.085, .035, y);
    const bone = .004 * gs(y, across > 0 ? .078 : .092, .018) * gs(up, -.12, .43);
    const x = b.D.lx + across * (width + bone) + .005 * arch;
    return [side * x, y + .012 * arch, -z, .78 + .17 * sst(0, .23, v) + .08 * up,
      mixW(foot, shin, sst(.06, ankle, y))];
  }, { raw: true, closed: true, flip: side < 0 });

  b.weight(foot, 1);
  for (const [offset, r, root, tip] of toes) {
    const point = (a, t, lift = 0) => {
      const [, w, top, sole] = toeProfile(t);
      const x = b.D.lx + offset * lerp(.92, 1, t) + r * w * S(a);
      const joint = (1 - sst(.35, .62, t)) * (.013 - r);
      const y = lerp(r * sole, r * top + joint, .5 + .5 * C(a)) + lift;
      return [side * x, y, -lerp(root, tip, t)];
    };
    b.set('skin', skin);
    b.surf(b.lo ? 6 : 12, b.lo ? 5 : 10, (u, v) => {
      const a = 2 * PI * u;
      return [...point(a, 1 - (1 - v) ** 1.45), .86 + .1 * C(a) + .06 * v];
    }, { raw: true, closed: true, flip: side < 0 });
    // A unha segue a curvatura da ponta, com o esmalte da cor do biquíni.
    if (b.lo) continue;
    b.set('skin', summerSkins[id].fabric);
    b.surf(6, 4, (u, v) => {
      const d = 2 * u - 1, corner = .045 * d * d;
      const t = lerp(.64 + corner, .88 - corner, v);
      return [...point(d * .675, t, .0006), .9 + .22 * v];
    }, { raw: true, flip: side < 0 });
  }
}

function solarDetails(b) {
  for (const s of [-1, 1]) {
    b.armBand(s, .935, .026, 'cloth', s > 0 ? plum : violet, .006)
      .armBand(s, .961, .011, 'metal', silver, .005);
  }
  b.stud(back, 1.397, .022, silver, { e: .014 });
  b.stud(back, 1.397, .013, plum, { e: .02, lay: 'crystal', glow: .45 });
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

// Seção que une a coxa ao quadril e ao fundo do biquíni.
// Os pesos também são compartilhados para a costura não abrir durante a corrida.
const opening = curve([
  [0, .028, .803, -.056], [.125, .084, .804, -.1], [.25, .155, .814, -.076],
  [.375, .184, .818, .004], [.5, .154, .81, .091], [.625, .087, .79, .11],
  [.75, .018, .795, .067], [.875, .009, .795, .004], [1, .028, .803, -.056],
]);
// A curva lateral se afunila para a cintura. O volume posterior se concentra
// em duas regiões arredondadas, com uma transição suave na base das costas.
function hipPoint(b, a, y) {
  // Mantém o alinhamento com cada coxa até a malha formar um anel único.
  a += .225 * S(2 * a) * (1 - sst(.86, start, y));
  const [x, , z] = b.tp(a, y), w = b.D.hp, depth = b.D.hd;
  const side = .15 * gs(y, .871, .114) * (1 - sst(.94, start, y));
  const rear = Math.max(0, S(a));
  const round = .309 * gs(x / w, .5, .46) - .2 * gs(x / w, 0, .225);
  const lift = gs(y, .876, .123) * (1 - sst(.951, start, y));
  return [x + w * side * C(a), y, z + depth * round * lift * rear];
}
// A altura da lateral é independente do volume do quadril.
const waist = a => .965 + .081 * C(a) ** 2 + .013 * S(a);
const cut = curve([
  [.125, 0], [.1875, .445], [.25, .685], [.375, .895], [.5, .932],
  [.625, .934], [.75, .938], [.8125, .93], [.875, .89], [.90625, .795], [.9375, 0],
]);
function bikiniBottom(b, side, skin, id) {
  const { base, trim, fabric } = summerSkins[id];
  const n = segments(b) / 2, thigh = side > 0 ? B.thR : B.thL;
  const opts = { raw: true, flip: side > 0 };
  const edge = u => {
    const [, x, y, z] = opening(u);
    return [side * x * b.D.hp / .166, y, z * b.D.hd / .122];
  };
  const weight = (x, y) => {
    if (y >= .93) return mixW(B.hips, B.spine, (y - .95) / .14);
    const hip = lerp(.795, .93, sst(0, .081, Math.abs(x)));
    return mixW(thigh, B.hips, sst(.725, hip, y));
  };
  b.set('skin', skin);
  b.surf(n, b.lo ? 8 : 16, (u, v) => {
    const seam = edge((u + .125) % 1);
    const y = v < .75 ? lerp(ankle, .69, v / .75) : lerp(.69, seam[1], (v - .75) * 4);
    const p = b.lp(side, front + 2 * PI * u, y), t = sst(.67, seam[1], y);
    const x = lerp(p[0], seam[0], t), z = lerp(p[2], seam[2], t);
    const w = y < .55 ? mixW(thigh + 1, thigh, (y - .45) / .1) : weight(x, y);
    return [x, y, z, .78 + .19 * v, w];
  }, { ...opts, closed: true });
  bareFoot(b, side, skin, n, id);

  // Fundo entre as pernas. As duas metades se encontram no eixo central.
  b.set('cloth', base);
  b.surf(n / 4, n / 8, (u, v) => {
    const [x, y, z] = edge(.75 + u * .25), a = x * (1 - v);
    return [a, y, z, .82, weight(a, y)];
  }, opts);
  // Uma superfície contínua do quadril até o cós mantém o recorte em V
  // alinhado ao corpo nas duas versões da malha.
  const rise = u => cut(u)[1] * (id === 'vera' ? .83 : 1);
  const point = (u, t) => {
    const a = front + PI * u, [x0, y0, z0] = edge(Math.min(.75, Math.max(0, u - .125)));
    const x1 = x0 * Math.min(1, u * 8, (1 - u) * 8), y = lerp(y0, waist(a), t);
    // Atrás, a coxa se une ao quadril mais cedo para arredondar o perfil.
    const p = hipPoint(b, a, y), f = sst(y0, lerp(.933, .875, sst(.1, .85, S(a))), y);
    const x = lerp(x1, side * p[0], f), z = lerp(z0, p[2], f);
    return [x, y, z, .97 + .03 * t, weight(x, y)];
  };
  // A troca dos eixos espelha também as diagonais dos triângulos.
  const half = (cols, rows, fn) => {
    if (side < 0) b.surf(cols, rows, fn, { raw: true });
    else b.surf(rows, cols, (u, v) => fn(v, u), { raw: true });
  };
  b.set('skin', skin);
  const first = .125, last = .9375;
  half(n * (last - first), b.lo ? 6 : 12, (u, v) => {
    const q = lerp(first, last, u);
    return point(q, rise(q) * v);
  });
  const panel = (color, from, to, rows) => {
    b.set('cloth', color);
    half(n, rows, (u, v) => point(u, lerp(rise(u), 1, lerp(from, to, v))));
  };
  panel(base, 0, .11, 1);
  panel(fabric, .11, .8, b.lo ? 3 : 6);
  panel(trim, .8, .87, 1);
  panel(base, .87, 1, 1);
  b.set('skin', skin);
  half(n, b.lo ? 3 : 6, (u, v) => {
    const a = front + PI * u, y = lerp(waist(a), start, v);
    const [x, , z] = hipPoint(b, a, y);
    return [side * x, y, z, 1 - .06 * v, weight(x, y)];
  });
}

export function summerOutfit(b, k, id) {
  swimTop(b, k.skin, id);
  for (const s of [-1, 1]) {
    b.arm(s, 'skin', k.skin, { y1: 1.459 }).hand(s, k.skin);
    bikiniBottom(b, s, k.skin, id);
  }
  beachDetails(b, id);
}

// Laço duplo que prende as duas tiras do quadril.
function bow(b, s, color, trim) {
  const a = front + s * 1.28;
  const y = waist(a) - .008;
  b.weight(...spineW(y));
  b.at(...b.tp(a, y, .009), 0, -s * 1.28, 0, () => {
    b.set('cloth', color);
    for (const d of [-1, 1]) {
      b.tube([[0, 0, 0], [d * .034, .018, -.008], [d * .043, .008, -.009],
        [d * .033, -.001, -.012], [0, 0, -.004]], .0045, 5);
      b.tube([[0, 0, 0], [d * .016, -.045, -.019], [d * .017, -.084, -.031]], .0045, 5);
    }
    b.set('gold', trim).blob(0, 0, -.007, .01, .01, .008, 1, 0, 1);
  });
}

function beachDetails(b, id) {
  const { base, trim, fabric } = summerSkins[id];
  const flower = (petals, center, scale) => {
    b.weight(B.head, 1);
    b.H(() => b.at(.093, .148, -.078, -.25, -.72, -.3, scale, () => hibiscus(b, petals, center)));
  };
  switch (id) {
    case 'kdoze':
      solarDetails(b);
      break;
    case 'luna':
      // Lua crescente bordada no lado direito do top.
      b.set('cloth', trim);
      b.surf(16, 1, (u, v) => {
        const a = lerp(.16, PI - .16, u), y = 1.332 - S(a) * (.034 - .014 * v);
        return [...b.tp(front + .57 + .143 * C(a), y, .006), 1, spineW(y)];
      }, { ds: true });
      break;
    case 'vera':
      // Óculos de mergulho e faixas de cobre na roupa de natação.
      b.goggles(trim, 0x6ce8eb, .19, -.104, .44, { sc: base, r: .104, rz: .121 });
      for (const s of [-1, 1]) {
        for (const h of [0, .019]) b.line([[front + s * .06, 1.26 + h],
          [front + s * .65, 1.273 + h], [front + s * 1.49, 1.279 + h]],
        .008, 'cloth', h ? trim : 0xfff1ce, { e: .006, n: 26 });
      }
      b.armBand(1, .942, .032, 'cloth', base, .006).armBand(1, .952, .012, 'metal', trim, .008);
      break;
    case 'rose':
      // Chapéu de palha com fita de terracota e hibisco na aba.
      b.cowboy(0xeac281, fabric, { lay: 'cloth', r: .233, hh: .78, y: .186, curl: -.01,
        droop: .028, tilt: -.028, roll: .08, edge: base, on: () =>
          b.at(.083, .031, -.074, -.1, -.67, .22, .86, () => hibiscus(b, trim, fabric)) });
      bow(b, -1, base, trim);
      bow(b, 1, base, trim);
      break;
    case 'nyx':
      // Flores tropicais e desenhos de folhas em verde-limão.
      flower(0xd05bcc, trim, 1.12);
      for (const s of [-1, 1]) {
        const f = a => front + s * a;
        for (const d of [-1, 1]) b.line([[f(.55), 1.285, .2], [f(.55 + d * .112), 1.31, 1],
          [f(.59), 1.342, .15]], .012, 'cloth', trim, { e: .006, n: 18 });
      }
      bow(b, 1, trim, base);
      break;
    case 'aurora':
      // Flor de sol e braceletes dourados.
      flower(0xffdf7d, base, .98);
      for (const s of [-1, 1]) {
        b.armBand(s, 1.308, .021, 'gold', trim, .005).armBand(s, 1.28, .008, 'gold', trim, .004);
        b.armBand(s, .949, .021, 'gold', trim, .006);
      }
      b.stud(front, 1.275, .013, trim, { e: .009 });
      b.weight(B.chest, 1).set('gold', trim);
      b.at(...b.tp(front, 1.275, .009), 0, 0, 0, () => ring(10, a =>
        b.at(0, 0, 0, 0, 0, a, () => b.loft([[.012, .006, .003], [.027, .001, .001]], 5))));
      break;
    case 'iris':
      // Duas tiras na cintura e moedas que repetem as do lenço.
      for (const s of [-1, 1]) {
        b.line([[front + s * 1.54, 1.274], [front + s * .69, 1.196],
          [front, 1.158], [front - s * .84, 1.109], [front - s * 1.53, 1.013]],
        .009, 'cloth', base, { e: .006, n: 38 });
        for (const a of [.31, .52, .73]) b.stud(front + s * a, triangle(a)[1] + .003,
          .007, trim, { e: .006 });
      }
      b.stud(front, 1.158, .015, trim, { e: .009 });
      b.stud(front, 1.158, .009, fabric, { e: .015, lay: 'crystal', glow: .3 });
      break;
  }
}
