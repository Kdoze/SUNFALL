// Árvore de comportamento mínima com rastreio do ramo ativo (exibido no modo desenvolvedor).
export const FAIL = 0, OK = 1, RUN = 2;
export class Node { constructor(name) { this.name = name; } }
export class Selector extends Node { constructor(name, kids) { super(name); this.kids = kids; } run(b, tr) { for (const k of this.kids) { const n = tr.length; tr.push(k.name); const r = k.run(b, tr); if (r !== FAIL) return r; tr.length = n; } return FAIL; } }
export class Sequence extends Node { constructor(name, kids) { super(name); this.kids = kids; } run(b, tr) { for (const k of this.kids) { const r = k.run(b, tr); if (r !== OK) return r; } return OK; } }
export class Cond extends Node { constructor(name, fn) { super(name); this.fn = fn; } run(b) { return this.fn(b) ? OK : FAIL; } }
export class Act extends Node { constructor(name, fn) { super(name); this.fn = fn; } run(b, tr) { const r = this.fn(b); if (r !== FAIL && tr[tr.length - 1] !== this.name) tr.push(this.name); return r === undefined ? RUN : r; } }
