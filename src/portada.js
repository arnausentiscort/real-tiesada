// El que la portada explica sola a partir del que ja hi ha apuntat: ningú ha d'omplir res
import { SEASONS } from './seasons/index.js';
import { calcGlobalStats, parseTime } from './utils.js';
import { getFormat } from './formats.js';

export const marcador = (m) => { const [gf, ga] = m.result.split('-').map(s => parseInt(s, 10)); return { gf, ga, r: gf > ga ? 'V' : gf < ga ? 'D' : 'E' }; };
export const COLOR_R = { V: 'text-gold', E: 'text-crema', D: 'text-garnet-clar' };
export const PARAULA = { V: 'Victòria', E: 'Empat', D: 'Derrota' };
export const jn = (m) => parseInt((m.jornada || '').replace(/\D/g, ''), 10) || 0;

const DIES = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
const MESOS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
export const deMes = (d) => `${/^[aeiouh]/.test(MESOS[d.getMonth()]) ? 'd\'' : 'de '}${MESOS[d.getMonth()]}`;
export const quan = (iso) => {
  const d = new Date(iso), avui = new Date();
  const n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(avui.getFullYear(), avui.getMonth(), avui.getDate())) / 86400000);
  return { dies: n, falta: n === 0 ? 'Avui' : n === 1 ? 'Demà' : `D'aquí ${n} dies`, dia: DIES[d.getDay()], num: d.getDate(), mes: deMes(d), hora: `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` };
};
export const proper = (db) => (db.calendar || []).filter(c => new Date(c.date) > new Date(Date.now() - 3 * 3600000) && !db.matches.some(m => m.jornada === c.jornada))
  .sort((a, b) => new Date(a.date) - new Date(b.date))[0] || null;

export const golejadorsDe = (m) => {
  const n = {};
  (m.events?.goals || []).filter(g => g.type === 'favor' && g.scorer).forEach(g => { n[g.scorer] = (n[g.scorer] || 0) + 1; });
  return Object.entries(n).sort((a, b) => b[1] - a[1]);
};
// El marcador gol a gol
export const evolucio = (m) => {
  let a = 0, b = 0;
  return [...(m.events?.goals || [])].sort((x, y) => parseTime(x.time) - parseTime(y.time)).map(g => {
    g.type === 'favor' ? a++ : b++;
    return { goal: g, t: parseTime(g.time), a, b };
  });
};

export const temporada = (db) => {
  const r = db.matches.map(marcador), n = (x) => r.filter(y => y.r === x).length;
  return { v: n('V'), e: n('E'), d: n('D'), gf: r.reduce((s, x) => s + x.gf, 0), ga: r.reduce((s, x) => s + x.ga, 0) };
};

// Fites: sumant tots els splits, qui és a tocar d'un número rodó
const RODONS = [10, 20, 25, 30, 40, 50, 75, 100, 125, 150, 200];
let carrera = null;
const totals = () => {
  if (carrera) return carrera;
  // Per `id`: al Split 1 els noms eren curts ("Sentis") i són la mateixa gent
  const sum = {}, add = (id, k, v) => { if (id && v) { (sum[id] ||= {})[k] = (sum[id][k] || 0) + v; } };
  for (const s of SEASONS) {
    if (!s.db?.matches?.length) continue;
    const id = (n) => s.db.roster.find(p => p.name === n)?.id;
    if (s.legacy) {
      s.db.matches.forEach(m => Object.entries(m.playerStats || {}).forEach(([n, x]) => { add(id(n), 'gols', x.gols); add(id(n), 'assistències', x.assists); add(id(n), 'aturades', x.parades); }));
      continue;
    }
    const st = calcGlobalStats(s.db, getFormat(s.format));
    for (const [k, l] of [['gols', st.topScorers], ['assistències', st.topAssists], ['aturades', st.saves]]) l.forEach(([n, v]) => add(id(n), k, v));
  }
  return (carrera = sum);
};
export const fites = (db) => {
  const out = [];
  for (const p of db.roster.filter(x => x.status !== 'baixa')) for (const [k, v] of Object.entries(totals()[p.id] || {})) {
    if (k === 'aturades' && p.position !== 'Porter') continue;
    const next = RODONS.find(x => x > v), falten = next - v, marge = k === 'aturades' ? 10 : next >= 40 ? 4 : 2;
    if (next && falten <= marge) out.push({ p, k, v, next, falten, pes: falten / marge - next / 1000 });
  }
  return out.sort((a, b) => a.pes - b.pes);
};
export const totalCarrera = (id) => totals()[id] || {};

// La prèvia: què se sap d'un rival per l'acta d'apuntamelo
export const TRAMS = 5;
export const previa = (R, slug) => {
  const nos = R?.equips.find(e => e.nosaltres), eq = R?.equips.find(e => e.slug === slug);
  if (!eq || !nos) return null;
  const jugats = R.partits.filter(p => p.ga != null && (p.a === slug || p.b === slug)).sort((x, y) => x.jornada - y.jornada);
  const trams = Array.from({ length: TRAMS }, () => ({ fa: 0, rep: 0 }));
  jugats.forEach(p => (p.gols || []).forEach(g => { trams[Math.min(TRAMS - 1, Math.floor(Math.max(0, g.min - 1) / 10))][g.equip === slug ? 'fa' : 'rep']++; }));
  const tot = trams.reduce((a, t) => ({ fa: a.fa + t.fa, rep: a.rep + t.rep }), { fa: 0, rep: 0 });
  const max = (k) => trams.reduce((b, t, i) => (t[k] > trams[b][k] ? i : b), 0);
  const cara = jugats.filter(p => p.a === nos.slug || p.b === nos.slug).map(p => ({ ...p, n: p.a === nos.slug ? p.ga : p.gb, e: p.a === nos.slug ? p.gb : p.ga }));
  return { eq, nos, jugats, trams, tot, fort: max('fa'), fluix: max('rep'), cara };
};
export const nomTram = (i) => `${i * 10}–${(i + 1) * 10}`;
export const ordinal = (n, f) => `${n}${f ? 'a' : n === 1 || n === 3 ? 'r' : n === 2 ? 'n' : n === 4 ? 't' : 'è'}`;
export const coma = (x, d = 1) => x.toFixed(d).replace('.', ',');
