// Compras e evolução: parte da recomendação da função e reavalia conforme o que o bot sofreu e observou.
import { ITEMS, ITEM, BUILDS, itemCost, canEquip, CATS } from '../data/items.js';
import { clamp } from '../core/math.js';

const RANGED = new Set(['atirador', 'recon', 'duelista', 'assassino', 'especialista']);
export function chooseNext(b) {
  const { a, sim, mind } = b, role = a.def.role, build = BUILDS[role], D = b.diff, H = mind.habits, prof = a.dmgProfile.filter(d => sim.time - d.t < 240);
  let sp = 0, bl = 0, far = 0, tot = 1; for (const d of prof) { tot += d.v; if (d.sp) sp += d.v; else bl += d.v; if (d.far) far += d.v; }
  const healer = [...H.healer.values()].some(v => v > 4), foesTank = mind.foes.filter(f => f.def.role === 'tanque').length, behind = mind.mates.reduce((q, m) => q + m.level, 0) - mind.foes.reduce((q, m) => q + m.level, 0), deaths = a.rec.deaths / Math.max(1, sim.time / 300);
  let best = null, bs = -1e9;
  for (const it of ITEMS) {
    if (a.items.includes(it.id)) continue; if (canEquip(it, a.items)) continue; if (a.items.some(i => ITEM[i].from === it.id || (ITEM[i].from && ITEM[ITEM[i].from].from === it.id))) continue;
    const idx = build.indexOf(it.id); let s = idx >= 0 ? 1.5 - idx * .055 : .15; const st = it.stats, c = itemCost(it, a.items);
    if (a.def.weapon.type === 'melee' && (st.ammo || st.reload || st.head)) s -= .5; if (!RANGED.has(role) && st.head) s -= .4;
    // Adaptação ao que foi vivido na partida (mais forte em bots experientes)
    const k = D.shop; if (st.spirit) s += k * clamp(sp / tot - .42, -.3, .6) * 1.1; if (st.armor) s += k * clamp(bl / tot - .45, -.3, .6) * 1.0; if (st.hp) s += k * clamp(deaths - 1, 0, 2) * .16; if ((st.speed || st.stamina) && far / tot > .4) s += k * .22; if (it.pas === 'antiheal' && healer && RANGED.has(role)) s += k * .75; if (st.pen && foesTank >= 2) s += k * .3; if (st.slowRes && mind.foes.some(f => ['nyx', 'otto', 'iris'].includes(f.def.id))) s += k * .1; if (behind < -4 && it.tier === 1) s += .15;
    if (it.from && a.items.includes(it.from)) s += .38; if (it.from && !a.items.includes(it.from) && c > a.gold * 1.6) s -= .2; s -= clamp((c - a.gold) / 4000, 0, 1.2) * (.75 - b.p.patience * .3); if (sim.time < 480 && it.tier > 2) s -= .8; s += (b.itemNoise[it.id] ??= b.rng.gauss(0, .1 + .25 * (1 - k)));
    if (s > bs) { bs = s; best = it; }
  }
  return best;
}
export function shop(b) { const { a, sim } = b; if (!sim.canShop(a)) return false; let n = 0; for (let i = 0; i < 6; i++) { const it = b.wish && !a.items.includes(b.wish.id) && !canEquip(b.wish, a.items) ? b.wish : chooseNext(b); b.wish = it; if (!it) break; const c = itemCost(it, a.items); if (a.gold < c) { // completa com item barato se sobrar muito espaço cedo
      break; } if (sim.buy(a, it.id)) break; n++; b.note(`comprou ${it.name}`); b.wish = null; } if (!b.wish) b.wish = chooseNext(b); b.lastShop = sim.time; return n > 0; }
export function levelUp(b) {
  const { a, sim } = b; let g = 0; while (a.points > 0 && g++ < 5) { if (sim.canRank(a, 3) && sim.rankUp(a, 3)) continue; const o = b.skillOrder, missing = o.find(i => a.abilities[i].rank === 0 && sim.canRank(a, i)); if (missing !== undefined) { sim.rankUp(a, missing); continue; } const n = o.find(i => sim.canRank(a, i)); if (n === undefined) break; sim.rankUp(a, n); }
}
export { CATS };
