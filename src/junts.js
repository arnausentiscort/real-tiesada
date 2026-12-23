// Què passa quan dos o tres coincideixen al camp
import { cutBonus } from './utils.js';

function combos(arr, k) {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [first, ...rest] = arr;
  return [
    ...combos(rest, k - 1).map(c => [first, ...c]),
    ...combos(rest, k),
  ];
}

function parseSeconds(timeStr) {
  const [m, s] = timeStr.split(':').map(Number);
  return m * 60 + (s || 0);
}

export function calcLineupStats(matches) {
  const pairData = {};
  const trioData = {};

  const getPair = (a, b) => {
    const key = [a, b].sort().join('|||');
    if (!pairData[key]) pairData[key] = { players: [a, b].sort(), secs: 0, goalsFor: 0, goalsAgainst: 0 };
    return pairData[key];
  };

  const getTrio = (arr3) => {
    const sorted = [...arr3].sort();
    const key = sorted.join('|||');
    if (!trioData[key]) trioData[key] = { players: sorted, secs: 0, goalsFor: 0, goalsAgainst: 0 };
    return trioData[key];
  };

  matches.forEach(match => {
    const subs = match.events?.substitutions || [];

    if (subs.length >= 2) {
      for (let i = 0; i < subs.length - 1; i++) {
        const cur  = subs[i];
        const next = subs[i + 1];
        const secs = parseSeconds(next.time) - parseSeconds(cur.time);
        if (secs <= 0) continue;
        const secsTot = secs + cutBonus(match, parseSeconds(cur.time), parseSeconds(next.time));

        const players = (cur.onPitch || []).filter(p => p !== cur.goalkeeper);

        for (let a = 0; a < players.length; a++)
          for (let b = a + 1; b < players.length; b++)
            getPair(players[a], players[b]).secs += secsTot;

        if (players.length >= 3)
          combos(players, 3).forEach(c => { getTrio(c).secs += secsTot; });
      }
    }

    (match.events?.goals || []).forEach(goal => {
      const op = goal.onPitch || [];
      if (!op.length) return;
      const isFor = goal.type === 'favor';

      for (let a = 0; a < op.length; a++) {
        for (let b = a + 1; b < op.length; b++) {
          const p = getPair(op[a], op[b]);
          if (isFor) p.goalsFor++; else p.goalsAgainst++;
        }
      }

      if (op.length >= 3)
        combos(op, 3).forEach(c => {
          const t = getTrio(c);
          if (isFor) t.goalsFor++; else t.goalsAgainst++;
        });
    });
  });

  const byFor = (a, b) => b.goalsFor - a.goalsFor || a.goalsAgainst - b.goalsAgainst;
  // Més gols encaixats junts; desempat pels que ho han fet en menys minuts
  const byAgainst = (a, b) => b.goalsAgainst - a.goalsAgainst || a.secs - b.secs;
  const allPairs = Object.values(pairData).filter(p => p.goalsFor > 0 || p.goalsAgainst > 0 || p.secs > 0);
  const allTrios = Object.values(trioData).filter(t => t.goalsFor > 0 || t.goalsAgainst > 0 || t.secs > 0);

  return {
    allPairs, allTrios,
    pairs: [...allPairs].filter(p => p.goalsFor > 0 || p.goalsAgainst > 0 || p.secs > 0).sort(byFor).slice(0, 10),
    trios: [...allTrios].filter(t => t.goalsFor > 0 || t.secs > 0).sort(byFor).slice(0, 5),
    pairsAgainst: allPairs.filter(p => p.goalsAgainst > 0).sort(byAgainst).slice(0, 10),
    triosAgainst: allTrios.filter(t => t.goalsAgainst > 0).sort(byAgainst).slice(0, 5),
  };
}
