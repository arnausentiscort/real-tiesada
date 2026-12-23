import { calcMatchStats, calcGoalkeeperStints, calcMatchRating, cutBonus, parseTime } from './utils.js';
import { RATING } from './rating.js';

const A = RATING.atac;
export const curt = (m) => m.jornada.replace('Jornada ', 'J');

// La nota de l'equip a cada jornada i la mitjana de les tres últimes
export const teamForm = (db) => {
  const rows = db.matches.map(m => {
    const [gf, ga] = m.result.split('-').map(s => parseInt(s, 10));
    return { match: m, nota: calcMatchRating(m).nota, res: gf > ga ? 'V' : gf < ga ? 'D' : 'E' };
  });
  return rows.map((r, i) => {
    const last = rows.slice(Math.max(0, i - 2), i + 1);
    return { ...r, mitjana: last.length === 3 ? last.reduce((a, x) => a + x.nota, 0) / 3 : null };
  });
};

const noted = (m) => Object.keys(m.shots || {}).length + Object.keys(m.keyPasses || {}).length > 0;

// L'atac d'un jugador a cada jornada, en gols equivalents (els mateixos valors que la nota).
// Del porter, el percentatge d'aturades. `valor` és null si no va jugar o no es va apuntar
export const playerForm = (db, name, format, isGK) => db.matches.map(match => {
  const { totals } = calcMatchStats(match, format);
  const gkSecs = (calcGoalkeeperStints(match, format)[name] || []).reduce((a, s) => a + s.end - s.start + (s.bonus || 0), 0);
  const goals = match.events?.goals || [];
  const senseMinuts = !Object.values(totals).some(s => s > 0);
  if (isGK) {
    const saves = match.savesManual?.[name] || 0;
    const ga = goals.filter(g => g.type === 'contra' && g.goalkeeper === name).length;
    return { match, secs: gkSecs, senseMinuts, saves, ga, valor: gkSecs > 0 && saves > 0 ? (saves / (saves + ga)) * 100 : null };
  }
  const secs = totals[name] || 0;
  const gols = goals.filter(g => g.type === 'favor' && g.scorer === name).length;
  const ass = goals.filter(g => g.type === 'favor' && g.assist === name).length;
  const shots = match.shots?.[name] || [];
  const porta = shots.filter(s => s.onTarget || s.post).length;
  const kp = (match.keyPasses?.[name] || []).length;
  const played = secs > 0 || gols + ass + shots.length + kp > 0;
  return {
    match, secs, senseMinuts, gols, ass, xuts: shots.length, kp, parcial: !noted(match),
    valor: played ? gols * A.gol + ass * A.assist + porta * A.xutPorta + (shots.length - porta) * A.xutFora + kp * A.passClau : null,
  };
});

// Minuts i gols amb tots dos jugadors al camp alhora (porter inclòs)
export const together = (db, a, b) => {
  const out = { secs: 0, gf: 0, ga: 0 };
  for (const m of db.matches) {
    const subs = m.events?.substitutions || [];
    for (let i = 0; i < subs.length - 1; i++) {
      const on = [...(subs[i].onPitch || []), subs[i].goalkeeper];
      if (!(subs[i].onPitch || []).length || !on.includes(a) || !on.includes(b)) continue;
      const t1 = parseTime(subs[i].time), t2 = parseTime(subs[i + 1].time);
      out.secs += Math.max(0, t2 - t1 + cutBonus(m, t1, t2));
    }
    for (const g of m.events?.goals || []) {
      const on = [...(g.onPitch || []), g.goalkeeper];
      if (on.includes(a) && on.includes(b)) out[g.type === 'favor' ? 'gf' : 'ga']++;
    }
  }
  return out;
};
