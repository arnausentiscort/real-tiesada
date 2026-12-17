// Valoració dels jugadors de camp (plantilla). Tot per 50 minuts jugats i comparat amb la mitjana de la plantilla:
// per sobre suma, per sota resta. No hi ha bonus per jugar més; amb menys de minMinuts no hi ha nota.
// Decisions d'Arnau (14/12/2026): regats fora de la nota; tirs = tots, els a porta/pal valen el doble; defensa amb pesos;
// pèrdua perillosa fora; el porter, a part.
import { calcMatchStats } from './utils.js';
import { DEFENSE_WEIGHT } from './defensa.js';

export const RATING = {
  centre: 70,        // nota d'un jugador exactament a la mitjana
  punts: 12,         // punts per cada desviació estàndard
  frenMinuts: 0,     // sense frè: la nota ve directament de les accions (el mínim de minuts ja protegeix de mostres petites)
  frenEquip: 200,    // la diferència de gols és la dada més sorollosa: frè més fort
  minDefensaPle: 150, // minuts apuntats de defensa (de mitjana per jugador) per tenir-hi tota la confiança
  difRol: 6,         // si la nota d'atac i la de defensa es diferencien menys d'això (i les dues són bones), és "Polivalent"
  minPolivalent: 70, // nota mínima a les DUES (la mitjana de la plantilla) per ser Polivalent
  minMinuts: 60,     // amb menys minuts jugats no es dona nota (mostra massa petita)
  blocs: { principal: 0.75, equip: 0.25 }, // cada nota: 75 % la seva (atac o defensa) + 25 % equip
  // Valor de cada acció d'atac en GOLS EQUIVALENTS (1 gol = 1). Mateixa unitat i mateix mètode que la defensa (defensa.js).
  // Un tir a porta o al pal acaba en gol 4 de cada 10 vegades a les nostres dades (0,35); un tir fora val menys (0,1).
  atac: { gol: 1, assist: 0.6, xutPorta: 0.35, xutFora: 0.1, passClau: 0.15 },
};
export const NOMS_ATAC = { gol: 'Gols', assist: 'Assistències', xutPorta: 'Tirs a porta o al pal', xutFora: 'Tirs fora', passClau: 'Passes clau' };

const cache = new WeakMap();
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);

export function buildRatings(db, format) {
  if (cache.has(db)) return cache.get(db);
  const names = db.roster.filter(p => p.position !== 'Porter' && p.status !== 'baixa').map(p => p.name);
  const R = Object.fromEntries(names.map(n => [n, { min: 0, minDef: 0, g: 0, a: 0, xp: 0, xf: 0, kp: 0, gf: 0, ga: 0, def: 0, tipus: {} }]));
  let hiHaDefensa = false;

  for (const m of db.matches) {
    const hasDef = Object.keys(m.defense || {}).length > 0;
    if (hasDef) hiHaDefensa = true;
    const { totals } = calcMatchStats(m, format);
    for (const n of names) {
      const mn = (totals[n] || 0) / 60;
      R[n].min += mn;
      if (hasDef) R[n].minDef += mn;
    }
    for (const g of m.events?.goals || []) {
      if (g.type === 'favor') {
        if (R[g.scorer]) R[g.scorer].g++;
        if (g.assist && R[g.assist]) R[g.assist].a++;
      }
      for (const p of g.onPitch || []) if (R[p]) { if (g.type === 'favor') R[p].gf++; else R[p].ga++; }
    }
    for (const [n, evs] of Object.entries(m.shots || {}))
      if (R[n]) for (const e of evs) { if (e.onTarget || e.post) R[n].xp++; else R[n].xf++; }
    for (const [n, evs] of Object.entries(m.keyPasses || {})) if (R[n]) R[n].kp += evs.length;
    for (const [n, evs] of Object.entries(m.defense || {}))
      if (R[n]) {
        R[n].def += evs.reduce((a, e) => a + (DEFENSE_WEIGHT[e.type] ?? 0.05), 0);
        for (const e of evs) R[n].tipus[e.type] = (R[n].tipus[e.type] || 0) + 1;
      }
  }

  // Una mètrica per 50 min, acostada a la mitjana segons els minuts, i en desviacions respecte a la plantilla
  const mitjanes = {};
  const zscores = (valor, minuts, tots, K = RATING.frenMinuts, clau = null) => {
    const jug = tots.filter(n => R[n][minuts] > 0);
    const totalMin = jug.reduce((a, n) => a + R[n][minuts], 0);
    const mu = totalMin ? jug.reduce((a, n) => a + valor(R[n]), 0) * 50 / totalMin : 0;
    const adj = Object.fromEntries(tots.map(n => {
      const mn = R[n][minuts];
      return [n, ((valor(R[n]) + mu * K / 50) * 50) / (mn + K)];
    }));
    if (clau) mitjanes[clau] = mu;
    const m0 = mean(jug.map(n => adj[n]));
    const sd = Math.sqrt(mean(jug.map(n => (adj[n] - m0) ** 2))) || 1;
    // El centre és la mitjana de la plantilla per 50 min (la mateixa que es veu a la web), així la suma de les accions quadra amb la nota
    return Object.fromEntries(tots.map(n => [n, R[n][minuts] > 0 ? Math.max(-2.5, Math.min(2.5, (adj[n] - mu) / sd)) : 0]));
  };

  // ATAC i DEFENSA funcionen igual: un sol "saco" en gols equivalents (suma de cada acció pel seu valor), per 50 min,
  // comparat amb la plantilla. Cap tipus d'acció és obligatori: no fer-ne una no resta, només suma el que fas.
  const A = RATING.atac;
  for (const n of names) { const r = R[n]; r.sacAtac = r.g * A.gol + r.a * A.assist + r.xp * A.xutPorta + r.xf * A.xutFora + r.kp * A.passClau; }
  const zS = zscores(r => r.sacAtac, 'min', names, undefined, 'atac');
  const zE = zscores(r => r.gf - r.ga, 'min', names, RATING.frenEquip, 'equip');
  const zD = hiHaDefensa ? zscores(r => r.def, 'minDef', names, undefined, 'defensa') : null;
  // Confiança de la defensa: amb pocs partits apuntats (poca mostra) pesa poc; arriba al 100 % quan cada jugador
  // té de mitjana RATING.minDefensaPle minuts apuntats. Així un sol partit no mou la nota com si fos tota la temporada.
  const amb = names.filter(n => R[n].minDef > 0);
  const confDef = Math.min(1, (amb.reduce((a, n) => a + R[n].minDef, 0) / (amb.length || 1)) / RATING.minDefensaPle);

  const w = RATING.blocs;
  // NOTA = TOT SUMAT. Atac i defensa són en gols equivalents, així que se sumen en un sol saco per 50 min i es compara amb l'equip.
  // Qui no té defensa apuntada compta com la mitjana de la plantilla en defensa (neutral).
  const vA = {}, vD = {};
  for (const n of names) {
    vA[n] = R[n].min > 0 ? R[n].sacAtac * 50 / R[n].min : mitjanes.atac;
    vD[n] = R[n].minDef > 0 ? R[n].def * 50 / R[n].minDef : (mitjanes.defensa || 0);
  }
  const jugs = names.filter(n => R[n].min > 0);
  const totals = jugs.map(n => vA[n] + vD[n]);
  const mT = mean(totals), sdT = Math.sqrt(mean(totals.map(x => (x - mT) ** 2))) || 1;
  const ppg = RATING.punts * w.principal / sdT;   // punts de nota per cada gol equivalent per 50 min (igual a atac i a defensa)

  // Dues notes per jugador, cadascuna per separat: la d'ATAC i la de DEFENSA. Totes dues porten un tros d'equip.
  // La que surt a la targeta és la més alta, i d'ella surt el rol (davanter / defensa / complet).
  const out = {};
  for (const n of names) {
    const atac = zS[n];
    const tDef = zD && R[n].minDef > 0 ? zD[n] : 0;
    const pAtac = RATING.punts * w.principal * atac;                 // punts que dona l'atac
    const pDef = RATING.punts * w.principal * confDef * tDef;         // punts que dona la defensa (pesa poc si hi ha pocs partits)
    const pEq = RATING.punts * w.equip * zE[n];                       // punts de l'equip (compten a les dues notes)
    const notaAtac = RATING.centre + pAtac + pEq, notaDef = RATING.centre + pDef + pEq;
    const clip = (x) => Math.min(99, Math.max(50, Math.round(x)));
    const qAtac = ppg * (vA[n] - mitjanes.atac), qDef = ppg * (vD[n] - (mitjanes.defensa || 0));  // punts de la nota total que venen de l'atac i de la defensa
    const notaTotal = RATING.centre + qAtac + qDef + pEq;
    const dif = notaAtac - notaDef;
    // Polivalent només si les dues notes són BONES (≥ minPolivalent) i semblants; si no, el rol és el de la nota més alta
    const bones = Math.min(notaAtac, notaDef) >= RATING.minPolivalent;
    const rol = bones && Math.abs(dif) < RATING.difRol ? 'Polivalent' : dif >= 0 ? 'Davanter' : 'Defensa';
    out[n] = {
      defensaMin: Math.round(R[n].minDef),
      rating: R[n].min >= RATING.minMinuts ? clip(notaTotal) : null,
      rol: R[n].min >= RATING.minMinuts ? rol : null,
      blocs: { atac, equip: zE[n], defensa: zD ? zD[n] : null },
      // Per a explicar la nota a la web: punts que aporta cada bloc sobre el 70 i cada mètrica per 50 min vs la plantilla
      explica: {
        notes: { atac: clip(notaAtac), defensa: clip(notaDef), total: clip(notaTotal) },
        punts: { atac: qAtac, equip: pEq, defensa: qDef },
        pesos: { atac: w.principal, equip: w.equip, defensa: w.principal },
        // Equip: una sola mesura (gols a favor menys en contra per 50 min)
        mesures: [
          { bloc: 'equip', nom: 'Gols a favor – en contra', v: (R[n].gf - R[n].ga) * 50 / R[n].min, m: mitjanes.equip },
        ].map(x => ({ ...x, v: +x.v.toFixed(2), m: +(x.m ?? 0).toFixed(2) })),
        // Atac i defensa: el mateix format. Cada acció amb el nombre que n'ha fet, el seu valor en gols, per 50 min i vs la plantilla
        detall: {
          atac: [['gol', R[n].g, 'g'], ['assist', R[n].a, 'a'], ['xutPorta', R[n].xp, 'xp'], ['xutFora', R[n].xf, 'xf'], ['passClau', R[n].kp, 'kp']].map(([k, n_, camp]) => {
            const tm = names.reduce((s, m) => s + R[m].min, 0), tn = names.reduce((s, m) => s + R[m][camp], 0);
            const v_ = n_ * 50 / R[n].min, m_ = tn * 50 / tm;
            return { key: k, nom: NOMS_ATAC[k], n: n_, pes: A[k], v: +v_.toFixed(2), m: +m_.toFixed(2), pts: ppg * A[k] * (v_ - m_) };
          }),
          defensa: Object.keys(DEFENSE_WEIGHT).filter(k => DEFENSE_WEIGHT[k] > 0).map(k => {
            const totalN = names.reduce((s, m) => s + (R[m].tipus[k] || 0), 0), totalMin = names.reduce((s, m) => s + R[m].minDef, 0);
            const n_ = R[n].tipus[k] || 0;
            const v_ = R[n].minDef > 0 ? n_ * 50 / R[n].minDef : 0, m_ = totalMin ? totalN * 50 / totalMin : 0;
            return { key: k, n: n_, pes: DEFENSE_WEIGHT[k], v: +v_.toFixed(2), m: +m_.toFixed(2), pts: R[n].minDef > 0 ? ppg * DEFENSE_WEIGHT[k] * (v_ - m_) : 0 };
          }),
        },
        sac: {
          atac: { v: +(R[n].sacAtac * 50 / R[n].min).toFixed(2), m: +mitjanes.atac.toFixed(2) },
          defensa: { v: R[n].minDef > 0 ? +(R[n].def * 50 / R[n].minDef).toFixed(2) : 0, m: +(mitjanes.defensa || 0).toFixed(2) },
        },
        confDef,
        defensaApuntada: !!(zD && R[n].minDef > 0),
      },
    };
  }
  out._meta = { partitsDefensa: db.matches.filter(m => Object.keys(m.defense || {}).length > 0).length, partits: db.matches.length,
    pendents: db.matches.filter(m => !Object.keys(m.defense || {}).length).map(m => String(m.jornada || '').replace('Jornada ', 'J')) };
  cache.set(db, out);
  return out;
}
