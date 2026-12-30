// Catálogo cosmético. O perfil guarda apenas o id de cada escolha.
import { AGENTS } from './agents.js';

const hex = n => '#' + n.toString(16).padStart(6, '0');
const sunset = { id: 'sunset', name: 'Poente', colors: ['#c7383f', '#351637', '#ffc35d'] };
export const summerPalette = {
  violet: 0x7928ca, lilac: 0xbc78ff, pearl: 0xeae8ff, plum: 0x421671, ink: 0x141019, silver: 0xd8d2e2,
};
export const lunarPalette = { night: 0x281e48, iris: 0x7551b8, moon: 0xcadfff };
const summerSkins = {
  kdoze: { name: 'Maré Solar', colors: [summerPalette.violet, summerPalette.ink, summerPalette.lilac] },
  luna: { name: 'Maré Lunar', colors: [lunarPalette.night, lunarPalette.iris, lunarPalette.moon] },
};
const catalog = new Map(AGENTS.map(({ id, look }) => {
  const classic = { id: 'classic', name: 'Clássica', colors: [look.cloth, look.cloth2, look.metal].map(hex) };
  const skins = [classic, sunset], summer = summerSkins[id];
  if (summer) skins.push({ id: 'summer', name: summer.name, colors: summer.colors.map(hex) });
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
