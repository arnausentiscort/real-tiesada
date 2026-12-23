import { buildRatings } from '../rating.js';

// Les targetes compten també els gols amb el porter titular a la porteria
export const ratingStats = (st) => ({ ...st, goalsFor: st.goalsForAll, goalsAgainst: st.goalsAgainstAll });

// ── Calcula rating 0-99 ───────────────────────────────────────────
// Jugadors de camp: src/rating.js (per 50 min, comparat amb la plantilla). Porter: fórmula pròpia, a part.
export function calcRating(player, stats, db) {
  const isGK = player.position === 'Porter';
  if (!isGK) return buildRatings(db)[player.name]?.rating ?? null;
  const goals    = stats.topScorers.find(([n])=>n===player.name)?.[1] || 0;
  const assists  = stats.topAssists.find(([n])=>n===player.name)?.[1] || 0;
  const minSecs  = stats.totalMinutes.find(([n])=>n===player.name)?.[1] || 0;
  const conceded = stats.goalsAgainstGK.find(([n])=>n===player.name)?.[1] || 0;
  const saves    = stats.saves.find(([n])=>n===player.name)?.[1] || 0;
  const gf       = stats.goalsFor.find(([n])=>n===player.name)?.[1] || 0;
  const ga       = stats.goalsAgainst.find(([n])=>n===player.name)?.[1] || 0;
  const mins     = minSecs / 60;

  let base = 60;
  if (isGK) {
    // Les aturades pesen més que els gols encaixats: un porter que fa paradones no pot sortir malparat
    base += 2;
    base += Math.min(saves * 3, 24);
    base -= Math.min(conceded * 0.6, 10);
    base += Math.min(mins / 10, 8);
    if (saves + conceded > 0) base += (saves / (saves + conceded)) * 10;
  } else {
    base += Math.min(goals * 6, 18);
    base += Math.min(assists * 4, 12);
    base += Math.min(gf * 0.8, 8);
    base -= Math.min(ga * 0.5, 8);
    base += Math.min(mins / 10, 6);
  }
  return Math.min(99, Math.max(50, Math.round(base)));
}
