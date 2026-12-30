import { RNG } from '../core/math.js';
import { skinsFor } from '../data/skins.js';

// A ordem de revelação difere da ordem do elenco. A vaga identifica o mesmo
// sorteio nas duas telas, sem consumir os números aleatórios da simulação.
export function botSkin(id, seed, slot) {
  const rng = new RNG(seed ^ 0x534b494e ^ Math.imul(slot + 1, 0x9e3779b1));
  return rng.pick(skinsFor(id)).id;
}
