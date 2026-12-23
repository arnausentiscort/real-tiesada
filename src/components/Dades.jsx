import React, { useMemo, useState } from 'react';
import { calcGlobalStats, calcMatchRating } from '../utils.js';
import { useSeason } from '../SeasonContext.jsx';
import { DEFENSE_TYPES, DEFENSE_WEIGHT } from '../defensa.js';
import { RATING, buildRatings } from '../rating.js';
import { goTo } from '../router.js';
import { COLOR_R, coma, jn, marcador, temporada } from '../portada.js';
import { Capcalera, H2, Pestanyes } from './ui.jsx';
import { Barres, Nuvol, Taula } from './dades/peces.jsx';
import Junts from './dades/Junts.jsx';
import ExportExcelButton from './ExportExcel.jsx';
import TeamForm from './TeamForm.jsx';

const T = [['equip', 'Equip'], ['gols', 'Gols'], ['perill', 'Xuts i passes'], ['defensa', 'Defensa'], ['impacte', 'Impacte'], ['junts', 'Junts'], ['minuts', 'Minuts'], ['porter', 'Porters']];
// Un pal val més que un xut a porta: el porter no hi va arribar
const perill = (r) => r.gols * 3 + r.post * 1.5 + r.porta;
const min = (s) => Math.round(s / 60);
const barra = (l) => l.filter(([, v]) => v > 0).map(([name, v]) => ({ name, v: [v] }));
const Dos = ({ children }) => <div className="grid md:grid-cols-2 gap-x-14 gap-y-12 items-start">{children}</div>;

let recordat = 'equip';

export default function Dades({ onSelectMatch }) {
  const { db, format, season } = useSeason();
  const st = useMemo(() => calcGlobalStats(db, format), [db, format]);
  const [tab, setTab] = useState(recordat);
  const V = { equip: Equip, gols: Gols, perill: Perill, defensa: Defensa, impacte: Impacte, junts: Junts, minuts: Minuts, porter: Porters }[tab];
  return (
    <div>
      <Capcalera sub={`${season.label}, ${db.matches.length} partits`} dreta={<ExportExcelButton/>}>Dades</Capcalera>
      <Pestanyes label="Quines dades" items={T} value={tab} onChange={t => { recordat = t; setTab(t); }} className="mb-8 -mx-4 px-4 md:mx-0 md:px-0"/>
      <V key={tab + season.id} db={db} st={st} format={format} onSelectMatch={onSelectMatch}/>
      <nav aria-label="Més dades" className="mt-16 border-t border-ratlla flex flex-wrap gap-x-8">{[['/mapa', 'Mapa de gols'], ['/galeria', 'Galeria'], ['/mvp', 'MVP']].map(([to, l]) => <button key={to} type="button" onClick={() => goTo(to)} className="min-h-[56px] font-display font-bold text-2xl hover:text-gold">{l}</button>)}</nav>
    </div>
  );
}

function Equip({ db, onSelectMatch }) {
  const t = temporada(db), notes = db.matches.map(m => ({ m, r: calcMatchRating(m) })).sort((a, b) => b.r.nota - a.r.nota);
  return (
    <div className="space-y-12">
      <dl className="grid grid-cols-3 md:grid-cols-5 gap-y-6">{[[t.v, 'victòries', 'text-gold'], [t.e, t.e === 1 ? 'empat' : 'empats', ''], [t.d, 'derrotes', 'text-garnet-clar'], [t.gf, 'gols a favor', ''], [t.ga, 'en contra', '']].map(([v, l, c]) =>
        <div key={l} className="flex flex-col-reverse"><dt className="text-sorra mt-1">{l}</dt><dd className={`font-display font-black text-7xl leading-[0.85] tabular-nums ${c}`}>{v}</dd></div>)}</dl>
      {db.matches.length > 1 && <section><H2>Forma per jornada</H2><TeamForm db={db} onSelectMatch={onSelectMatch}/></section>}
      <section><H2>Millors partits</H2><p className="text-sorra max-w-prose mb-4">Nota sobre 10: resultat, atac, defensa (gols i xuts seus a porta) i porter.</p>
        <ol className="md:columns-2 md:gap-14">{notes.map(({ m, r }) => { const x = marcador(m); return (
          <li key={m.id} className="break-inside-avoid"><button type="button" onClick={() => onSelectMatch(m)} className="group w-full min-h-[60px] border-t border-ratlla grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 text-left">
            <b className="font-display font-extrabold text-3xl tabular-nums">{coma(r.nota)}</b><span className="min-w-0 leading-tight"><span className="block font-semibold text-[17px] truncate group-hover:text-gold transition-colors">{m.opponent}</span><span className="text-pols">J{jn(m)}, {r.label.toLowerCase()}</span></span>
            <span className={`font-display font-bold text-3xl tabular-nums ${COLOR_R[x.r]}`}>{x.gf}–{x.ga}</span></button></li>); })}</ol></section>
    </div>
  );
}

function Gols({ st, db }) {
  const gf = Object.fromEntries(st.goalsForAll), ga = Object.fromEntries(st.goalsAgainstAll);
  const dos = db.roster.map(p => ({ name: p.name, v: [gf[p.name] || 0, ga[p.name] || 0] })).filter(r => r.v[0] + r.v[1]).sort((a, b) => b.v[0] - a.v[0]);
  return (
    <div className="space-y-12"><Dos>
      <section><H2>Golejadors</H2><Barres rows={barra(st.topScorers)}/></section>
      <section><H2>Assistències</H2><Barres rows={barra(st.topAssists)}/></section></Dos>
      <section><H2>Amb ells al camp</H2><p className="text-sorra max-w-prose mb-4">Gols que hem fet (daurat) i rebut (grana) mentre jugaven, també de porter.</p>
        <Barres rows={dos} tons={['gold', 'garnet']} quants={20} dret={r => <span className="text-2xl"><span className="text-gold">{r.v[0]}</span><span className="text-pols">–</span><span className="text-garnet-clar">{r.v[1]}</span></span>}/></section>
      {st.yellowCards.length > 0 && <section className="md:max-w-[50%]"><H2>Targetes grogues</H2><Barres rows={barra(st.yellowCards)}/></section>}
    </div>
  );
}

function Perill({ st, db }) {
  const O = (l) => Object.fromEntries(l || []), g = O(st.topScorers), a = O(st.topAssists), tot = O(st.shotsTotal), on = O(st.shotsOnTarget), pal = O(st.shotsPost), kp = O(st.keyPasses), dr = O(st.dribbles), mi = O(st.totalMinutes);
  const all = db.roster.map(({ name: n }) => { const porta = on[n] || 0, post = pal[n] || 0, fora = (tot[n] || 0) - porta - post; return { name: n, porta, post, fora, gols: g[n] || 0, ass: a[n] || 0, kp: kp[n] || 0, dr: dr[n] || 0, mins: mi[n] || 0, valor: (porta + post) * RATING.atac.xutPorta + fora * RATING.atac.xutFora }; }).map(r => ({ ...r, x: r.kp + r.dr, y: r.gols + r.ass, perill: perill(r) }));
  const nuvol = all.filter(r => r.mins > 0), mitj = (k) => Math.max(...nuvol.map(r => r[k]), 3) / 2;
  return (
    <div className="space-y-12">
      <section><H2>Xuts</H2><p className="text-sorra max-w-prose mb-2">Toca una columna per ordenar. «Valor» compta 0,35 gols per xut a porta o al pal i 0,1 per xut fora.</p>
        <Taula rows={all.filter(r => r.porta + r.post + r.fora + r.gols > 0).sort((p, q) => q.perill - p.perill)} cols={[{ k: 'gols', l: 'Gols' }, { k: 'porta', l: 'A porta' }, { k: 'post', l: 'Pal' }, { k: 'fora', l: 'Fora' }, { k: 'valor', l: 'Valor', fmt: coma }]}/></section>
      <section><H2>Creació de perill</H2><p className="text-sorra max-w-prose mb-5">Qui inventa i qui acaba. Toca una cara.</p>
        <Nuvol data={nuvol} x="x" y="y" mx={mitj('x')} my={mitj('y')} ex="Passes clau i regats" ey="Gols i assistències" racons={['Acaben', 'Ho fan tot', 'Creen']}
          detall={s => `${s.gols} gols, ${s.ass} assistències, ${s.kp} passes clau, ${s.dr} regats i ${s.porta} xuts a porta en ${min(s.mins)} minuts.`}/></section>
      <Dos><section><H2>Passes clau</H2><Barres rows={barra(st.keyPasses || [])}/></section><section><H2>Regats</H2><Barres rows={barra(st.dribbles || [])}/></section></Dos>
    </div>
  );
}

function Defensa({ st, db }) {
  const val = (k, n) => (st.defense?.[k] || []).find(([x]) => x === n)?.[1] ?? 0;
  const rows = db.roster.map(p => ({ name: p.name, ...Object.fromEntries(DEFENSE_TYPES.map(t => [t.key, val(t.key, p.name)])) })).map(r => ({ ...r, valor: DEFENSE_TYPES.reduce((a, t) => a + r[t.key] * (DEFENSE_WEIGHT[t.key] || 0), 0) })).filter(r => DEFENSE_TYPES.some(t => r[t.key]));
  const R = useMemo(() => buildRatings(db), [db]);
  const nuvol = db.roster.filter(p => R[p.name]?.rating != null).map(p => { const e = R[p.name].explica; return { name: p.name, x: e.sac.defensa.v, y: e.sac.atac.v, mx: e.sac.defensa.m, my: e.sac.atac.m, nota: R[p.name].rating, rol: R[p.name].rol, a: e.notes.atac, d: e.notes.defensa }; });
  return (
    <div className="space-y-12">
      <section><H2>Accions de defensa</H2>{rows.length ? <><p className="text-sorra max-w-prose mb-2">«Valor» suma cada acció pel que evita, en gols. Les pèrdues perilloses no resten.</p>
        <Taula rows={rows} inicial="valor" cols={[{ k: 'valor', l: 'Valor', fmt: coma }, ...DEFENSE_TYPES.map(t => ({ k: t.key, l: t.short, title: t.hint }))]}/></> : <p className="text-sorra">D'aquesta temporada no se'n van apuntar.</p>}</section>
      {nuvol.length > 0 && <section><H2>Atac i defensa</H2><p className="text-sorra max-w-prose mb-5">En gols equivalents per 50 minuts. Les línies són la mitjana de l'equip.</p>
        <Nuvol data={nuvol} x="x" y="y" mx={nuvol[0].mx || 0.5} my={nuvol[0].my || 0.5} ex="Defensa" ey="Atac" racons={['Davanters', 'Polivalents', 'Defenses']} detall={s => `Nota ${s.nota}${s.rol ? `, ${String(s.rol).toLowerCase()}` : ''}. Atac ${s.a ?? '–'} i defensa ${s.d ?? '–'}.`}/></section>}
    </div>
  );
}

function Impacte({ st, db, format }) {
  const [mode, setMode] = useState('camp'), M = format.totalMinutes, gk = mode === 'porter', tot = mode === 'tot';
  const O = Object.fromEntries, L = { c: O(st.minutesCamp), p: O(st.minutesPorter), fc: O(st.goalsFor), fp: O(st.goalsForGK), ac: O(st.goalsAgainst), ap: O(st.goalsAgainstGK) };
  const s = (c, p, n) => (gk ? 0 : L[c][n] || 0) + (gk || tot ? L[p][n] || 0 : 0);
  const rows = db.roster.map(({ name: n }) => { const secs = s('c', 'p', n), k = secs ? M * 60 / secs : 0; return { name: n, secs, v: [s('fc', 'fp', n) * k, s('ac', 'ap', n) * k] }; }).filter(r => r.secs >= (gk ? 600 : 1800)).sort((a, b) => (b.v[0] - b.v[1]) - (a.v[0] - a.v[1]));
  return (
    <section><H2>Gols per {M} minuts amb ells al camp</H2><p className="text-sorra max-w-prose">Daurat, els que fem; grana, els que rebem. Amb {gk ? 10 : 30} minuts o més.</p>
      <Pestanyes label="On jugaven" value={mode} onChange={setMode} items={[['camp', 'De camp'], ['porter', 'De porter'], ['tot', 'Tot']]} className="my-4"/>
      <Barres key={mode} rows={rows} tons={['gold', 'garnet']} quants={20} dret={r => { const d = r.v[0] - r.v[1]; return <><span className={`block text-3xl ${d > 0.05 ? 'text-gold' : d < -0.05 ? 'text-garnet-clar' : ''}`}>{d > 0 ? '+' : ''}{coma(d)}</span><span className="font-sans font-normal text-sm text-pols">{coma(r.v[0])} a {coma(r.v[1])}</span></>; }}/></section>
  );
}

const Minuts = ({ st }) => <section><H2>Minuts de camp</H2><Barres rows={barra(st.minutesCamp)} tons={['crema']} quants={20} fmt={v => `${min(v)}'`}/></section>;

function Porters({ st }) {
  return <Dos>{[['Aturades', st.saves], ['Minuts a la porteria', st.minutesPorter, v => `${min(v)}'`, 'crema'], ['Gols encaixats', st.goalsAgainstGK, String, 'garnet'], ['Gols de l\'equip amb ells de porter', st.goalsForGK]].filter(([, l]) => l.some(([, v]) => v > 0)).map(([t, l, f, c]) =>
    <section key={t}><H2>{t}</H2><Barres rows={barra(l)} fmt={f} tons={[c || 'gold']}/></section>)}</Dos>;
}
