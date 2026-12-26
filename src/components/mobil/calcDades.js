import { calcGlobalStats } from '../../utils.js';
import { buildRatings, RATING } from '../../rating.js';
import { DEFENSE_TYPES, DEFENSE_WEIGHT } from '../../defensa.js';
import { calcLineupStats } from '../LineupStats.jsx';

const MIN_CAMP = 1800, MIN_JUNTS = 2400;

// Tot el que se sap de cada jugador, en una sola fila
export function dadesEquip(db, format) {
  const s = calcGlobalStats(db, format), R = buildRatings(db), T = format.totalMinutes * 60;
  const de = (l, n) => (l || []).find(([x]) => x === n)?.[1] || 0;
  const jug = db.roster.map(p => {
    const n = p.name, xuts = de(s.shotsTotal, n), porta = de(s.shotsOnTarget, n), pal = de(s.shotsPost, n), secs = de(s.minutesCamp, n), gf = de(s.goalsFor, n), ga = de(s.goalsAgainst, n);
    const def = Object.fromEntries(DEFENSE_TYPES.map(t => [t.key, de(s.defense[t.key], n)]));
    const prou = secs >= MIN_CAMP, e = R[n]?.rating != null ? R[n].explica : null;
    const minP = de(s.minutesPorter, n), atur = de(s.saves, n), gaP = de(s.goalsAgainstGK, n);
    return {
      p, n, nom: p.shirtName || n.split(' ')[0].toUpperCase(), porter: p.position === 'Porter',
      gols: de(s.topScorers, n), ass: de(s.topAssists, n), xuts, porta, pal, fora: xuts - porta - pal, kp: de(s.keyPasses, n), reg: de(s.dribbles, n),
      vAtac: (porta + pal) * RATING.atac.xutPorta + (xuts - porta - pal) * RATING.atac.xutFora,
      ...def, vDef: DEFENSE_TYPES.reduce((a, t) => a + def[t.key] * (DEFENSE_WEIGHT[t.key] || 0), 0),
      min: Math.round(secs / 60), gf, ga, gf50: prou ? gf / secs * T : null, ga50: prou ? ga / secs * T : null, net: prou ? (gf - ga) / secs * T : null,
      groc: de(s.yellowCards, n), minP: Math.round(minP / 60), atur, gaP, gfP: de(s.goalsForGK, n), pct: atur + gaP ? Math.round(atur / (atur + gaP) * 100) : null,
      atac50: e?.sac.atac.v ?? null, def50: e?.sac.defensa.v ?? null, mA: e?.sac.atac.m, mD: e?.sac.defensa.m,
    };
  });
  const L = calcLineupStats(db.matches);
  const junts = l => l.map(x => ({ ...x, min: Math.round(x.secs / 60), net: x.secs >= MIN_JUNTS ? (x.goalsFor - x.goalsAgainst) / x.secs * T : null, gf: x.goalsFor, ga: x.goalsAgainst })).filter(x => x.net != null);
  return { T: format.totalMinutes, jug, parelles: junts(L.allPairs), trios: junts(L.allTrios), meta: R._meta };
}
export const signe = v => (v == null ? '—' : (v > 0.049 ? '+' : v < -0.049 ? '−' : '') + Math.abs(v).toFixed(1));
export const colorNet = v => (v == null ? '#6b7280' : v > 0.049 ? '#34d399' : v < -0.049 ? '#f0796d' : '#E5C07B');
