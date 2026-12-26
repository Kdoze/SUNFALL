// Partituras da trilha. Cada tema tem compasso, andamento, tom, instrumentos e melodias próprios.
// Melodia: nota:duração em colcheias; “-” é pausa; “|” só separa compassos. Acordes: um por compasso.
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pc = s => (PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? 11 : 0)) % 12;
export const midi = s => { const m = /^([A-G][#b]?)(\d)$/.exec(s); return PC[m[1][0]] + (m[1][1] === '#' ? 1 : m[1][1] === 'b' ? -1 : 0) + (+m[2] + 1) * 12; };
export const chord = s => { const [a, b] = s.split('/'), m = /^([A-G][#b]?)(m?)(7?)$/.exec(a), r = pc(m[1]), n = [r, (r + (m[2] ? 3 : 4)) % 12, (r + 7) % 12]; if (m[3]) n.push((r + 10) % 12); return { r, n, b: b ? pc(b) : r, min: !!m[2] }; };
const sec = (ch, mel) => { const C = ch.trim().split(/\s+/).map(chord), M = []; let p = 0; if (mel) for (const tk of mel.split(/[\s|]+/)) { if (!tk) continue; const [n, l] = tk.split(':'), L = +l * 2; if (n !== '-') M.push([p, midi(n), L]); p += L; } return { ch: C, mel: M, len: p }; };

export const THEMES = {
  // Lobby: valsa de saloon em Sol maior, sem nada de batalha
  lobby: { name: 'Último Trago', gain: 1.28, bpm: 100, bar: 12, style: 'waltz', S: {
    A: sec('G D/F# Em Em C G/B Am D G B7 Em C G/D D7 G G', 'B4:4 D5:2 | A4:4 D5:2 | G4:3 A4:1 B4:2 | B4:6 | C5:4 E5:2 | B4:4 D5:2 | A4:3 B4:1 C5:2 | A4:6 | B4:4 D5:2 | B4:4 D#5:2 | E5:3 F#5:1 G5:2 | E5:6 | D5:3 B4:1 G4:2 | A4:4 F#4:2 | G4:6 | -:6'),
    B: sec('Em Em Am Am D D G B7 Em C G E7 Am D7 G G', 'G5:4 F#5:2 | E5:4 B4:2 | C5:3 D5:1 E5:2 | E5:6 | F#5:4 E5:2 | D5:4 A4:2 | B4:3 C5:1 D5:2 | D#5:6 | G5:4 F#5:2 | E5:4 C5:2 | D5:3 E5:1 D5:2 | G#4:4 B4:2 | C5:3 B4:1 A4:2 | F#4:4 A4:2 | G4:6 | -:6'),
    R: sec('C G Am Em C G D D7') },
    form: [['A', { lead: 'piano', thin: 1 }], ['A', { lead: 'acc' }], ['B', { lead: 'whis', gtr: 1 }], ['A', { lead: 'acc', gtr: 1 }], ['R', { gtr: 1, thin: 1 }], ['B', { lead: 'piano' }], ['A', { lead: 'harm', gtr: 1 }], ['R', { gtr: 1, thin: 1 }]] },
  // Escolha confirmada e carregamento: relógio, tensão e o riff do duelo
  draft: { name: 'Contagem', gain: 1.1, bpm: 112, bar: 16, style: 'clock', S: {
    A: sec('Dm Dm Dm/F Gm Dm Dm Bb A7', 'D4:3 F4:1 G4:2 A4:2 | -:8 | D4:3 F4:1 G4:2 F4:2 | -:8 | D4:3 F4:1 G4:2 A4:2 | -:4 C5:2 A4:2 | Bb4:4 G4:4 | A4:8') }, form: [['A', { lead: 'twang' }], ['A', { lead: 'twang', up: 1 }]] },
  // Amanhecer: cavalgada em Ré menor, o tema principal da batalha
  dawn: { name: 'Primeira Luz', bpm: 132, bar: 16, style: 'gallop', S: {
    I: sec('Dm Dm Bb A7', 'D5:3 A4:1 D5:2 E5:2 | F5:6 E5:1 D5:1 | D5:3 Bb4:1 D5:2 F5:2 | E5:4 C#5:4'),
    A: sec('Dm Dm F C Bb F A7 Dm', 'D5:3 A4:1 D5:2 E5:2 | F5:3 E5:1 D5:4 | C5:3 A4:1 C5:2 D5:2 | E5:6 C5:2 | D5:3 Bb4:1 D5:2 F5:2 | C5:3 A4:1 F4:4 | E5:2 C#5:2 A4:2 C#5:2 | D5:6 -:2'),
    B: sec('Gm Dm C F Gm Dm A7 Dm', 'G5:4 F5:2 D5:2 | F5:4 E5:2 D5:2 | E5:3 D5:1 C5:2 E5:2 | F5:6 A4:2 | Bb4:2 D5:2 G5:4 | F5:3 E5:1 D5:2 A4:2 | C#5:2 E5:2 A5:4 | D5:8'),
    R: sec('Dm Dm C C Bb Bb C A7', 'A3:1 D4:1 F4:2 E4:2 D4:2 | -:8 | G3:1 C4:1 E4:2 D4:2 C4:2 | -:8 | F3:1 Bb3:1 D4:2 C4:2 Bb3:2 | -:8 | C4:2 D4:2 E4:2 G4:2 | A4:8') },
    form: [['I', { lead: 'horn', hot: 1 }], ['A', { lead: 'twang', hot: 1 }], ['A', { lead: 'whis', two: 'twang' }], ['B', { lead: 'trp', hot: 1 }], ['A', { lead: 'twang' }], ['R', { lead: 'twang' }], ['A', { lead: 'whis' }], ['B', { lead: 'fid' }], ['A', { lead: 'horn', hot: 1 }], ['R', { lead: 'twang' }], ['R', {}]] },
  // Meio-dia: perseguição de trem em Mi menor, banjo e gaita
  noon: { name: 'Rédea Solta', lead: 1.35, gain: 1.08, bpm: 144, bar: 16, style: 'train', S: {
    A: sec('Em Em G D C G Am B7', 'B4:2 E5:2 G5:2 F#5:1 E5:1 | E5:3 D5:1 B4:4 | D5:2 G5:2 B5:2 A5:1 G5:1 | A5:3 F#5:1 D5:4 | E5:2 G5:2 C6:2 B5:1 A5:1 | B5:3 G5:1 D5:4 | C5:2 E5:2 A5:2 G5:2 | F#5:4 D#5:4'),
    B: sec('Am Em D G Am Em C B7', 'A5:3 B5:1 C6:2 A5:2 | G5:3 F#5:1 E5:4 | F#5:3 G5:1 A5:2 F#5:2 | G5:3 A5:1 B5:4 | C6:2 B5:2 A5:2 E5:2 | G5:2 F#5:2 E5:2 B4:2 | E5:2 C5:2 E5:2 G5:2 | F#5:6 B4:2'),
    R: sec('Em Em C D Em Em C D') },
    form: [['R', {}], ['A', { lead: 'harm' }], ['A', { lead: 'fid' }], ['B', { lead: 'harm', two: 'fid' }], ['R', {}], ['A', { lead: 'banjo' }], ['B', { lead: 'fid' }], ['A', { lead: 'harm', two: 'fid', hot: 1 }], ['R', {}], ['R', {}]] },
  // Pôr do sol: rumba flamenca em Lá menor, trompetes em terças e castanholas
  sunset: { name: 'Duelo ao Poente', lead: 1.1, gain: 1.24, bpm: 118, bar: 16, style: 'rumba', S: {
    A: sec('Am G F E Am G F E', 'A4:2 C5:1 B4:1 A4:2 E5:2 | D5:3 C5:1 B4:2 D5:2 | C5:3 B4:1 A4:2 C5:2 | B4:3 A4:1 G#4:4 | A4:2 C5:1 E5:1 A5:4 | G5:3 F5:1 E5:2 D5:2 | F5:2 E5:1 D5:1 C5:2 A4:2 | G#4:2 B4:2 E5:4'),
    B: sec('Dm Am E7 Am F C Dm E7', 'F5:4 E5:2 D5:2 | E5:4 C5:2 A4:2 | B4:2 D5:2 G#4:2 B4:2 | A4:3 B4:1 C5:4 | A5:3 G5:1 F5:2 C5:2 | G5:3 F5:1 E5:4 | F5:2 E5:2 D5:2 F5:2 | E5:8'),
    R: sec('Am G F E Am G F E') },
    form: [['R', {}], ['A', { lead: 'trp', third: 1 }], ['B', { lead: 'trp' }], ['A', { lead: 'gtr' }], ['R', {}], ['B', { lead: 'fid' }], ['A', { lead: 'trp', third: 1, hot: 1 }], ['R', {}], ['R', { lo: 1 }]] },
  // Noite: Dó menor pesado e lento, coro, celesta e tambores
  night: { name: 'Lua de Prata', gain: 1.15, bpm: 92, bar: 16, style: 'moon', S: {
    A: sec('Cm Cm Ab Fm Cm Eb G7 G7', 'G4:4 C5:2 D5:2 | Eb5:6 D5:2 | C5:4 Ab4:2 C5:2 | F5:6 Eb5:2 | D5:3 Eb5:1 C5:4 | Bb4:4 G4:4 | B4:3 C5:1 D5:4 | G4:8'),
    B: sec('Ab Bb Cm Cm Fm Cm G7 Cm', 'Eb5:4 C5:2 Eb5:2 | D5:4 F5:4 | G5:6 F5:1 Eb5:1 | Eb5:8 | Ab5:4 G5:2 F5:2 | G5:4 Eb5:4 | D5:3 C5:1 B4:4 | C5:8'),
    R: sec('Cm Cm Ab Bb') },
    form: [['R', {}], ['A', { lead: 'harm' }], ['B', { lead: 'chor' }], ['R', {}], ['A', { lead: 'twang' }], ['B', { lead: 'horn', hot: 1 }], ['R', {}]] },
  // Eclipse: o tema principal volta em disparada, com orquestra, coro e guitarras
  eclipse: { name: 'Sunfall', lead: 1.3, gain: .94, bpm: 152, bar: 16, style: 'epic', S: {
    A: sec('Dm Dm F C Bb F A7 Dm', 'D5:3 A4:1 D5:2 E5:2 | F5:3 E5:1 D5:4 | C5:3 A4:1 C5:2 D5:2 | E5:6 C5:2 | D5:3 Bb4:1 D5:2 F5:2 | C5:3 A4:1 F4:4 | E5:2 C#5:2 A4:2 C#5:2 | D5:6 -:2'),
    B: sec('Gm Dm C F Gm Dm A7 Dm', 'G5:4 F5:2 D5:2 | F5:4 E5:2 D5:2 | E5:3 D5:1 C5:2 E5:2 | F5:6 A4:2 | Bb4:2 D5:2 G5:4 | F5:3 E5:1 D5:2 A4:2 | C#5:2 E5:2 A5:4 | D5:8'),
    C: sec('Dm Eb Dm Eb Bb Gm A7 A7', 'A4:2 A4:1 Bb4:1 A4:4 | G4:2 G4:1 Bb4:1 G4:4 | A4:2 A4:1 Bb4:1 A4:2 D5:2 | Eb5:4 Bb4:4 | D5:4 Bb4:4 | D5:2 C5:2 Bb4:2 G4:2 | A4:4 C#5:4 | E5:8') },
    form: [['C', { lead: 'chor' }], ['A', { lead: 'horn', two: 'strs' }], ['B', { lead: 'trp', two: 'horn' }], ['C', { lead: 'horn', two: 'chor' }], ['A', { lead: 'twang', two: 'strs' }], ['C', { lead: 'chor' }], ['B', { lead: 'strs', two: 'horn' }]] },
};
export const phase = m => m < 9.5 ? 'dawn' : m < 19.5 ? 'noon' : m < 29.5 ? 'sunset' : m < 39.5 ? 'night' : 'eclipse';
