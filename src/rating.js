// Valoració dels jugadors de camp (plantilla). Tot per 50 minuts jugats i comparat amb la mitjana de la plantilla:
// per sobre suma, per sota resta. Amb pocs minuts, el valor s'acosta a la mitjana (no hi ha bonus per jugar més).
// Decisions d'Arnau (14/12/2026): regats fora de la nota; tirs = tots, els a porta/pal valen el doble; defensa amb pesos;
// pèrdua perillosa fora; el porter, a part.
import { calcMatchStats } from './utils.js';
import { DEFENSE_WEIGHT } from './defensa.js';

export const RATING = {
  centre: 70,        // nota d'un jugador exactament a la mitjana
  punts: 12,         // punts per cada desviació estàndard
  frenMinuts: 100,   // "minuts virtuals" a la mitjana: amb menys d'aquests minuts pesa més la mitjana
  frenEquip: 200,    // la diferència de gols és la dada més sorollosa: frè més fort
  minDefensaPle: 150, // minuts apuntats de defensa (de mitjana per jugador) per tenir-hi tota la confiança
  difRol: 6,         // si la nota d'atac i la de defensa es diferencien menys d'això (i les dues són bones), és "Polivalent"
  minPolivalent: 70, // nota mínima a les DUES (la mitjana de la plantilla) per ser Polivalent
  minMinuts: 60,     // amb menys minuts jugats no es dona nota (mostra massa petita)
  blocs: { principal: 0.75, equip: 0.25 }, // cada nota: 75 % la seva (atac o defensa) + 25 % equip
  atac: { gols: 0.35 + 0.05, assist: 0.25, xuts: 0.20, passClau: 0.15 }, // gols 40, assist. 25, xuts 20, pas clau 15
  xutFora: 0.5,      // un xut fora val la meitat d'un a porta o al pal
};

const cache = new WeakMap();
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);

export function buildRatings(db, format) {
  if (cache.has(db)) return cache.get(db);
  const names = db.roster.filter(p => p.position !== 'Porter' && p.status !== 'baixa').map(p => p.name);
  const R = Object.fromEntries(names.map(n => [n, { min: 0, minDef: 0, g: 0, a: 0, xuts: 0, kp: 0, gf: 0, ga: 0, def: 0, tipus: {} }]));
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
      if (R[n]) R[n].xuts += evs.reduce((a, e) => a + (e.onTarget || e.post ? 1 : RATING.xutFora), 0);
    for (const [n, evs] of Object.entries(m.keyPasses || {})) if (R[n]) R[n].kp += evs.length;
    for (const [n, evs] of Object.entries(m.defense || {}))
      if (R[n]) {
        R[n].def += evs.reduce((a, e) => a + (DEFENSE_WEIGHT[e.type] ?? 1), 0);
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
    return Object.fromEntries(tots.map(n => [n, R[n][minuts] > 0 ? Math.max(-2.5, Math.min(2.5, (adj[n] - m0) / sd)) : 0]));
  };

  const zG = zscores(r => r.g, 'min', names, undefined, 'gols');
  const zA = zscores(r => r.a, 'min', names, undefined, 'assist');
  const zX = zscores(r => r.xuts, 'min', names, undefined, 'xuts');
  const zK = zscores(r => r.kp, 'min', names, undefined, 'passClau');
  const zE = zscores(r => r.gf - r.ga, 'min', names, RATING.frenEquip, 'equip');
  const zD = hiHaDefensa ? zscores(r => r.def, 'minDef', names, undefined, 'defensa') : null;
  // Confiança de la defensa: amb pocs partits apuntats (poca mostra) pesa poc; arriba al 100 % quan cada jugador
  // té de mitjana RATING.minDefensaPle minuts apuntats. Així un sol partit no mou la nota com si fos tota la temporada.
  const amb = names.filter(n => R[n].minDef > 0);
  const confDef = Math.min(1, (amb.reduce((a, n) => a + R[n].minDef, 0) / (amb.length || 1)) / RATING.minDefensaPle);

  const w = RATING.blocs, a = RATING.atac;

  // Dues notes per jugador, cadascuna per separat: la d'ATAC i la de DEFENSA. Totes dues porten un tros d'equip.
  // La que surt a la targeta és la més alta, i d'ella surt el rol (davanter / defensa / complet).
  const out = {};
  for (const n of names) {
    const atac = a.gols * zG[n] + a.assist * zA[n] + a.xuts * zX[n] + a.passClau * zK[n];
    const tDef = zD && R[n].minDef > 0 ? zD[n] : 0;
    const pAtac = RATING.punts * w.principal * atac;                 // punts que dona l'atac
    const pDef = RATING.punts * w.principal * confDef * tDef;         // punts que dona la defensa (pesa poc si hi ha pocs partits)
    const pEq = RATING.punts * w.equip * zE[n];                       // punts de l'equip (compten a les dues notes)
    const notaAtac = RATING.centre + pAtac + pEq, notaDef = RATING.centre + pDef + pEq;
    const clip = (x) => Math.min(99, Math.max(50, Math.round(x)));
    const dif = notaAtac - notaDef;
    // Polivalent només si les dues notes són BONES (≥ minPolivalent) i semblants; si no, el rol és el de la nota més alta
    const bones = Math.min(notaAtac, notaDef) >= RATING.minPolivalent;
    const rol = bones && Math.abs(dif) < RATING.difRol ? 'Polivalent' : dif >= 0 ? 'Davanter' : 'Defensa';
    out[n] = {
      defensaMin: Math.round(R[n].minDef),
      rating: R[n].min >= RATING.minMinuts ? clip(Math.max(notaAtac, notaDef)) : null,
      rol: R[n].min >= RATING.minMinuts ? rol : null,
      blocs: { atac, equip: zE[n], defensa: zD ? zD[n] : null },
      // Per a explicar la nota a la web: punts que aporta cada bloc sobre el 70 i cada mètrica per 50 min vs la plantilla
      explica: {
        notes: { atac: clip(notaAtac), defensa: clip(notaDef) },
        punts: { atac: pAtac, equip: pEq, defensa: pDef },
        pesos: { atac: w.principal, equip: w.equip, defensa: w.principal * confDef },
        mesures: [
          { bloc: 'atac', pes: a.gols, nom: 'Gols', v: R[n].g * 50 / R[n].min, m: mitjanes.gols },
          { bloc: 'atac', pes: a.assist, nom: 'Assistències', v: R[n].a * 50 / R[n].min, m: mitjanes.assist },
          { bloc: 'atac', pes: a.xuts, nom: 'Tirs (els fora valen la meitat)', v: R[n].xuts * 50 / R[n].min, m: mitjanes.xuts },
          { bloc: 'atac', pes: a.passClau, nom: 'Passes clau', v: R[n].kp * 50 / R[n].min, m: mitjanes.passClau },
          ...(zD && R[n].minDef > 0 ? [{ bloc: 'defensa', nom: 'Accions defensives (en gols equivalents)', v: R[n].def * 50 / R[n].minDef / 22, m: mitjanes.defensa / 22 }] : []),
          { bloc: 'equip', nom: 'Gols a favor – en contra', v: (R[n].gf - R[n].ga) * 50 / R[n].min, m: mitjanes.equip },
        ].map(x => ({ ...x, v: +x.v.toFixed(2), m: +(x.m ?? 0).toFixed(2) })),
        // Detall de la defensa: cada tipus d'acció amb els seus nombres, per 50 min i comparat amb la plantilla
        defensaDetall: Object.keys(DEFENSE_WEIGHT).filter(k => DEFENSE_WEIGHT[k] > 0).map(k => {
          const totalN = names.reduce((s, m) => s + (R[m].tipus[k] || 0), 0), totalMin = names.reduce((s, m) => s + R[m].minDef, 0);
          const n_ = R[n].tipus[k] || 0;
          return { key: k, n: n_, pes: DEFENSE_WEIGHT[k], v: R[n].minDef > 0 ? +(n_ * 50 / R[n].minDef).toFixed(2) : 0, m: totalMin ? +(totalN * 50 / totalMin).toFixed(2) : 0 };
        }),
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
