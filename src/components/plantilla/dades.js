import { buildRatings } from '../../rating.js';
import { calcGoalkeeperStints, calcMatchStats, cutBonus, parseTime } from '../../utils.js';

// El rol surt de les notes (atac / defensa), no de la posició fixa. L'original queda a _posOriginal
export function rolDe(player, db) {
  if (!player || player.position === 'Porter') return player && { ...player, _posOriginal: player.position };
  const rol = buildRatings(db)[player.name]?.rol;
  return { ...player, _posOriginal: player.position, position: rol || (player.position === 'Migcampista' ? 'Polivalent' : player.position) };
}
export const ROLS = ['Porter', 'Defensa', 'Polivalent', 'Davanter'];
// Qui és bo surt d'un altre color: or, plata o bronze segons la nota
export const nivell = (n) => n >= 85 ? { nom: 'or', color: '#FFD24A', glow: 'rgba(255,210,74,0.32)' } : n >= 75 ? { nom: 'plata', color: '#D3D8DF', glow: 'rgba(211,216,223,0.20)' } : n >= 65 ? { nom: 'bronze', color: '#D98A4B', glow: 'rgba(217,138,75,0.20)' } : null;
export const POS = { Porter: ['POR', '#F5A524'], Defensa: ['DEF', '#6AA5FF'], Migcampista: ['MIG', '#4CC38A'], Polivalent: ['POL', '#B79CFF'], Davanter: ['DAV', '#FF7A6B'] };
export const PLURAL = { Porter: 'Porters', Defensa: 'Defenses', Polivalent: 'Polivalents', Davanter: 'Davanters' };
export const val = (l, n) => (l || []).find(([x]) => x === n)?.[1] || 0;

export function videoDe(match, time) {
  if (!match || !time) return null;
  const s = Math.max(0, parseTime(time) + (match.videoOffset || 0) - 1);
  if (match.vimeoId) return `https://vimeo.com/${match.vimeoId}#t=${s}s`;
  if (match.youtubeId) return `https://www.youtube.com/watch?v=${match.youtubeId}&t=${s}s`;
  return null;
}
export const momentsDe = (db, n) => db.matches.flatMap(match => (match.events?.retransmissio || []).filter(e => (e.players || []).includes(n))
  .sort((a, b) => parseTime(a.time) - parseTime(b.time)).map(e => ({ ...e, match })));
export const golsDe = (db, n, k) => db.matches.flatMap(match => (match.events?.goals || []).filter(g => g.type === 'favor' && g[k] === n).map(g => ({ ...g, match })));

// Amb qui ha compartit més minuts de camp
export function companysDe(db, n) {
  const S = {};
  for (const m of db.matches) {
    const subs = m.events?.substitutions || [];
    for (let i = 0; i < subs.length - 1; i++) {
      const a = parseTime(subs[i].time), b = parseTime(subs[i + 1].time), secs = b - a + cutBonus(m, a, b);
      const on = (subs[i].onPitch || []).filter(p => p !== subs[i].goalkeeper);
      if (secs > 0 && on.includes(n)) on.forEach(p => { if (p !== n) S[p] = (S[p] || 0) + secs; });
    }
  }
  return Object.entries(S).sort((a, b) => b[1] - a[1]);
}

export const jornades = (db, n, format) => db.matches.map(match => {
  const { totals, finalTime } = calcMatchStats(match, format), gols = match.events?.goals || [], xuts = match.shots?.[n] || [];
  const gk = (calcGoalkeeperStints(match, format)[n] || []).reduce((a, s) => a + s.end - s.start + (s.bonus || 0), 0);
  return { match, sense: !Object.values(totals).some(s => s > 0), final: finalTime || 0, camp: totals[n] || 0, gk, gols: gols.filter(g => g.type === 'favor' && g.scorer === n).length, ass: gols.filter(g => g.type === 'favor' && g.assist === n).length, xuts: xuts.length, porta: xuts.filter(s => s.onTarget).length };
});
