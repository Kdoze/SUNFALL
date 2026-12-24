// Marcos e detalhes que enriquecem cada região. Só o lado leste é descrito; o espelho cuida do outro.
import { WATER_Y } from './terrain.js';
const PI = Math.PI;

export function enrich(B, map, H) {
  const { col } = map; let swamp = [];
  B.mirror(side => {
    const m = side ? 1 : -1, y = (x, z) => H(m * x, z);
    const put = (t, x, z, yaw, shape, o = {}, s = 1, dy = -.1) => shape ? B.solid(t, x, (o.y ?? y(x, z)) + dy, z, yaw, s, shape, { side, ...o }) : B.prop(t, x, (o.y ?? y(x, z)) + dy, z, yaw, s, { side, ...o });
    const arch = (x, z, yaw, t, v) => { const h = y(x, z) - .3; B.prop('arcopedra', x, h, z, yaw, 1, { tint: t, v }); B.at(x, h, z, yaw, () => { for (const s of [-1, 1]) { B.box(s * 6.2, 0, 1.9, 1.6, 0, 3.6, 'rock', { hidden: true }); B.box(s * 4.6, 0, 1.5, 1.4, 3.4, 5.6, 'rock', { hidden: true }); } B.box(0, 0, 3.8, 1.3, 5, 7.4, 'rock', { hidden: true }); }); };
    const camp = (x, z, fx, fz, a) => { put('tenda', x, z, a, { hx: 1.35, hz: 1.7, h: 1.9, mat: 'wood' }, { tint: side ? 0xb8a0b8 : 0xd8b888 }); put('fogueira', fx, fz, 0, null, { light: true }, 1, .02); put('sacos', x + (fx - x) * .3 + 1.9, z + 1.9, a, { r: .55, h: .8, mat: 'wood' }); };
    // Saída da cidade: estátuas dos fundadores guardando a estrada da base
    for (const s of [-1, 1]) put('estatua', 204, s * 22, PI / 2, { hx: 1.5, hz: 1.5, h: 6, mat: 'stone' });
    // Barricadas de sacos de areia: cobertura baixa diante de cada posto do meio
    for (const [x, z] of [[78, -8.4], [142, 8.4], [203, -8.6]]) put('barricada', x, z, PI / 2 + .12, { hx: 1.55, hz: .42, h: 1.12, mat: 'wood' });
    for (const [x, z] of [[92, -205 + 14], [168, -207], [96, 187], [172, 189]]) put('barricada', x, z, PI / 2 - .1, { hx: 1.55, hz: .42, h: 1.12, mat: 'wood' });
    // Varais entre os prédios, braseiros na praça da estação, vasos e sacaria nas fachadas
    for (const [x, z, h, l, v] of [[63.1, -20, 6.2, 13, 1], [87.4, -18.5, 5.4, 6, 2], [108.5, -22, 6.6, 5.8, 3], [128.9, -19, 5.8, 6.4, 4], [63.1, 22, 5.6, 13, 5], [108.5, 19, 6.2, 5.8, 1], [87.4, 23, 6.9, 6, 3]]) B.prop('varal', x, h, z, 0, 1, { len: l, v });
    // Cordões de luz e bandeirolas atravessando a rua principal, acima do trem
    [54, 80, 106, 131, 154].forEach((x, i) => { const k = i % 2 ? .12 : -.1; B.prop('cordaluz', x, 8.6, 0, PI / 2 + k, 1, { len: 26.5, v: i }); for (const q of [-1, 1]) B.box(x - q * Math.sin(k) * 13.25, -q * Math.cos(k) * 13.25, .11, .11, 0, 8.6, 'wood', { hidden: true }); });
    for (const s of [-1, 1]) put('cerbero', 26.5, s * 12.4, 0, { r: .32, h: 1.2, mat: 'metal' }, { light: true }, 1.25);
    for (const [x, z, v] of [[55.4, -13.7, 0], [71.2, -13.7, 1], [103.8, -13.7, 2], [133.6, -13.7, 3], [177, -13.7, 0], [43.8, 13.7, 2], [82.8, 13.7, 3], [92, 13.7, 0], [124.4, 13.7, 1], [145.3, 13.7, 2]]) B.prop('floreira', x, .02, z, z > 0 ? PI : 0, 1, { v });
    for (const [x, z] of [[59, -30], [88, -36], [112, 33], [146, 34], [176, -30]]) put('sacos', x, z, x, { r: .55, h: .8, mat: 'wood' });
    put('placa', 196.5, 11.8, .4, { r: .14, h: 3, mat: 'wood' }); put('placa', 46, -60, 1.2, { r: .14, h: 3, mat: 'wood' }); put('placa', 60, 62, 2.4, { r: .14, h: 3, mat: 'wood' });
    // Cânion: mineração em cima e embaixo
    put('torreperf', 172, -246, .3, { hx: 1.9, hz: 1.9, h: 10, mat: 'wood' }); put('guindaste', 180, -216, 2.2, { r: 1.1, h: 6, mat: 'wood' }); put('guindaste', 130, -220, -.6, { r: 1.1, h: 6, mat: 'wood' }); put('moinho', 217, -236, .5, { r: 1.75, h: 8.4, mat: 'wood' }, { spin: 1 });
    put('vagao', 60, -232, 1.35, { hx: 1.3, hz: 3.7, h: 3.4, mat: 'wood' }, { tint: side ? 0x5f3a6e : 0x8c3b30 }); put('cranio', 16, -244, 2.6, { hx: 1.5, hz: 2.4, h: 2.7, mat: 'stone' }); put('cranio', 53, -150, .7, { hx: 1.5, hz: 2.4, h: 2.7, mat: 'stone' }); arch(205, -169, .5, 0xc8704a, 1); camp(196, -234, 200, -238, .6); camp(222, -206, 222, -212, 2.2);
    // Mata seca: poços abandonados, moinhos e sucata do tempo do Colosso
    put('moinho', 162, -98, .4, { r: 1.75, h: 8.4, mat: 'wood' }, { spin: 1 }); put('moinho', 196, -60, -.5, { r: 1.75, h: 8.4, mat: 'wood' }, { spin: 1 }); put('torreperf', 214, -62, .5, { hx: 1.9, hz: 1.9, h: 10, mat: 'wood' });
    put('engrenagem', 130, -140, .8, { hx: .9, hz: 2.6, h: 3.3, mat: 'metal' }); put('engrenagem', 186, -140, -.6, { hx: .9, hz: 2.6, h: 3.3, mat: 'metal' }, {}, .85); put('vagao', 51, -140, .5, { hx: 1.3, hz: 3.7, h: 3.4, mat: 'wood' }, { tint: 0x7f6a4a }); arch(193, -78, 1.1, 0xb8683e, 2); camp(108, -84, 114, -84, 1.2);
    // Dunas: rostos antigos, obeliscos em volta da pirâmide e ossadas
    put('rostoantigo', 168, 72, -.5, { hx: 2.1, hz: 1.7, h: 4.5, mat: 'sandstone' }); put('rostoantigo', 53, 129, 2.4, { hx: 1.8, hz: 1.45, h: 3.8, mat: 'sandstone' }, {}, .85); for (const [x, z] of [[97, 98], [127, 98], [202, 94]]) put('obelisco', x, z, .2, { hx: .8, hz: .8, h: 6.6, mat: 'sandstone' }); put('cranio', 226, 108, 1.4, { hx: 1.5, hz: 2.4, h: 2.7, mat: 'stone' }); arch(82, 140, .3, 0xd8a878, 3); arch(191, 88, -.9, 0xd0a070, 4); put('moinho', 71, 78, 1, { r: 1.75, h: 8.4, mat: 'wood' }, { spin: 1 }); camp(146, 69, 150, 73, 2.5);
    // Bases: balão ancorado e braseiros na avenida do Coração
    put('balao', 334, 62, 0, { r: .85, h: 1.4, mat: 'wood' }, { v: side }, 1, -2.35); for (const s of [-1, 1]) for (const x of [262, 292]) put('cerbero', x, s * 9.8, 0, { r: .32, h: 1.2, mat: 'metal' }, { light: true }, 1.4);
    // Pântano: cogumelos gigantes, canoas, nenúfares e lanternas à deriva
    const r = map.rng, clear = (x, z, d) => { for (const c of col.list) if (Math.hypot(c.x - m * x, c.z - z) < c.r + d) return false; return true; }, L = map.lanes.bot, taken = []; let n = 0;
    for (let k = 0; side && k < 900 && n < 74; k++) { const x = r.range(6, 236), z = r.range(156, 252), kind = n < 14 ? 'cogumelao' : n < 21 ? 'canoa' : n < 52 ? 'nenufar' : 'lanternaflut', solid = kind === 'cogumelao', h = H(x, z), deep = h < WATER_Y - .28; if (solid ? h < WATER_Y - .8 || L.project(x, z, {}).off < 13 || !clear(x, z, 2.2) : !deep || !clear(x, z, kind === 'canoa' ? 2.6 : 1.1) || (kind === 'canoa' && L.project(x, z, {}).off < 12)) continue; if (map.pads.some(p => Math.hypot(Math.abs(p.x) - x, p.z - z) < 4) || map.chests.some(p => Math.hypot(Math.abs(p.x) - x, p.z - z) < 4) || map.camps.some(p => Math.hypot(Math.abs(p.x) - x, p.z - z) < 9) || taken.some(p => Math.hypot(p.x - x, p.z - z) < (solid ? 9 : 3.4))) continue; taken.push({ x, z, kind, a: r.range(0, 6), s: r.range(.85, 1.25), v: n }); n++; }
    if (side) swamp = taken;
  });
  // Os achados do lado leste valem para os dois lados
  B.mirror(side => { const m = side ? 1 : -1; for (const q of swamp) { if (q.kind === 'cogumelao') B.solid('cogumelao', q.x, H(m * q.x, q.z) - .15, q.z, q.a, q.s, { r: .5 * q.s, h: 2.4 * q.s, mat: 'wood' }, { v: q.v, light: true }); else B.prop(q.kind, q.x, WATER_Y + (q.kind === 'canoa' ? -.02 : .01), q.z, q.a, q.s, { v: q.v, light: q.kind === 'lanternaflut' }); } });
}
