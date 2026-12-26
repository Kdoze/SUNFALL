// Utilitários de interface: criação de elementos, atualização só quando muda, retratos e cartões.
export const h = (tag, cls = '', html, on) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined && html !== null) { if (html instanceof Node) e.append(html); else if (Array.isArray(html)) e.append(...html.filter(Boolean)); else e.innerHTML = html; } if (on) for (const k in on) e.addEventListener(k, on[k]); return e; };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const txt = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
export const htm = (e, v) => { if (e._h !== v) { e._h = v; e.innerHTML = v; } };
export const cls = (e, c, on) => { const k = '_c' + c; on = !!on; if (e[k] !== on) { e[k] = on; e.classList.toggle(c, on); } };
export const sty = (e, k, v) => { const q = '_s' + k; if (e[q] !== v) { e[q] = v; if (k[0] === '-') e.style.setProperty(k, v); else e.style[k] = v; } };
export const vis = (e, on) => sty(e, 'display', on ? '' : 'none');
export const FACES = {};
export function setFace(id, url) {
  FACES[id] = url;
  document.documentElement.style.setProperty('--face-' + id, 'url(' + url + ')');
}
export const face = (id, c = '') => `<span class="face ${c}" style="background-image:var(--face-${esc(id)})"></span>`;
export const pct = v => Math.round(v * 100) + '%';
export const num = v => Math.round(v).toLocaleString('pt-BR');
export const clock = s => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
export const btn = (label, fn, c = '') => { const b = h('button', 'btn ' + c, label); b.type = 'button'; b.addEventListener('click', e => { snd.play(c.includes('back') ? 'back' : 'ok'); fn(e, b); }); b.addEventListener('mouseenter', () => snd.play('move')); return b; };
export const snd = { play() {} };
