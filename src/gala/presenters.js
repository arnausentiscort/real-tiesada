import { AWARDS, VOTERS, ABSENTS } from './premis.js';

// Mateix resultat a la pantalla i al mòbil del presentador: només depèn dels finalistes
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

// Qui queda fora d'un premi: els finalistes (jugador) o els protagonistes de les jugades finalistes
export const involved = (award, picks) => award.kind === 'play'
  ? picks.flatMap(id => award.candidates.find(c => c.id === id)?.players || [])
  : picks;

export function assignPresenters(finalistsByAward) {
  const load = Object.fromEntries(VOTERS.map(n => [n, 0]));
  const out = {};
  for (const a of AWARDS) {
    const out_ = new Set(involved(a, finalistsByAward[a.id] || []));
    const pool = VOTERS.filter(n => !out_.has(n) && !ABSENTS.includes(n));
    if (!pool.length) { out[a.id] = null; continue; }
    const min = Math.min(...pool.map(n => load[n]));
    const best = pool.filter(n => load[n] === min).sort((x, y) => hash(a.id + x) - hash(a.id + y))[0];
    load[best]++;
    out[a.id] = best;
  }
  return out;
}
