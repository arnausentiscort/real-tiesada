import { DATABASE_S3 } from '../seasons/s3/index.js';
import { resolveRoster } from '../players.js';
import { calcGlobalStats } from '../utils.js';
import { FORMATS } from '../formats.js';

const roster = resolveRoster(DATABASE_S3);
const g = calcGlobalStats({ ...DATABASE_S3, roster }, FORMATS.f7);
const get = (list, name) => (list.find(([n]) => n === name) || [, 0])[1];

const played = (name) => DATABASE_S3.matches.filter(m =>
  (m.events?.substitutions || []).some(s => s.goalkeeper === name || (s.onPitch || []).includes(name))).length;

export const player = (name) => roster.find(p => p.name === name) || { name, shirtName: name.toUpperCase(), photo: null };

// Fitxa de la temporada d'un jugador
export function seasonCard(name) {
  const p = player(name);
  return {
    ...p,
    matches: played(name),
    minutes: Math.round(get(g.totalMinutes, name) / 60),
    goals: get(g.topScorers, name),
    assists: get(g.topAssists, name),
    shots: get(g.shotsTotal, name),
    keyPasses: get(g.keyPasses, name),
    dribbles: get(g.dribbles, name),
    saves: get(g.saves, name),
  };
}

// Radar: 5 eixos normalitzats (0..1) contra el màxim de l'equip
export const RADAR_AXES = [
  { key: 'goals', label: 'Gols' },
  { key: 'assists', label: 'Assist.' },
  { key: 'shots', label: 'Xuts' },
  { key: 'keyPasses', label: 'Passades clau' },
  { key: 'minutes', label: 'Minuts' },
];
export function radar(name, pool) {
  const cards = pool.map(seasonCard);
  const me = seasonCard(name);
  return RADAR_AXES.map(a => {
    const max = Math.max(1, ...cards.map(c => c[a.key]));
    return { ...a, value: me[a.key] / max };
  });
}
