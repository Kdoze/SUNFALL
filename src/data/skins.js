// Catálogo cosmético. O perfil guarda apenas o id de cada escolha.
import { AGENTS } from './agents.js';

const hex = n => '#' + n.toString(16).padStart(6, '0');
const sunset = { id: 'sunset', name: 'Poente', colors: ['#c7383f', '#351637', '#ffc35d'] };
export const summerPalette = {
  violet: 0x7928ca, lilac: 0xbc78ff, pearl: 0xeae8ff, plum: 0x421671, ink: 0x141019, silver: 0xd8d2e2,
};
// As amostras no menu usam os mesmos pigmentos do tecido, das tiras e do viés.
export const summerSkins = {
  vera:   { name: 'Brisa de Cobre',  fabric: 0x169b9c, base: 0x114753, trim: 0xffb447 },
  luna:   { name: 'Maré Lunar',      fabric: 0x7551b8, base: 0x281e48, trim: 0xcadfff },
  rose:   { name: 'Rosa dos Ventos', fabric: 0xbd4332, base: 0x495d32, trim: 0xffe4ae },
  nyx:    { name: 'Maré Selvagem',   fabric: 0x732b74, base: 0x223d32, trim: 0xb3e562 },
  aurora: { name: 'Sol de Âmbar',    fabric: 0xffefc2, base: 0xcb6616, trim: 0xffca46 },
  iris:   { name: 'Cartas ao Mar',   fabric: 0xbe326b, base: 0x441855, trim: 0xffc75b },
  kdoze:  { name: 'Maré Solar',      fabric: summerPalette.violet, base: summerPalette.ink, trim: summerPalette.lilac },
};
const catalog = new Map(AGENTS.map(({ id, look }) => {
  const classic = { id: 'classic', name: 'Clássica', colors: [look.cloth, look.cloth2, look.metal].map(hex) };
  const skins = [classic, sunset], summer = summerSkins[id];
  if (summer) skins.push({ id: 'summer', name: summer.name, colors: [summer.fabric, summer.base, summer.trim].map(hex) });
  return [id, skins];
}));

export const skinsFor = id => catalog.get(id) ?? [];
export function skinFor(id, skinId) {
  const list = skinsFor(id);
  return list.find(s => s.id === skinId) ?? list[0];
}
export const equippedSkin = (profile, id) => skinFor(id, profile?.skins?.[id]);

export function equipSkin(profile, id, skinId) {
  if (!skinsFor(id).some(s => s.id === skinId)) return false;
  if (!profile.skins || typeof profile.skins !== 'object' || Array.isArray(profile.skins)) profile.skins = {};
  profile.skins[id] = skinId;
  return true;
}
