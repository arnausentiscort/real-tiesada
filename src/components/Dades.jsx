import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { calcGlobalStats, calcMatchRating } from '../utils.js';
import { useSeason } from '../SeasonContext.jsx';
import { DEFENSE_TYPES, DEFENSE_WEIGHT } from '../defensa.js';
import { RATING, buildRatings } from '../rating.js';
import { goTo } from '../router.js';
import { COLOR_R, coma, jn, marcador, temporada } from '../portada.js';
import { Capcalera, H2, Pestanyes, Xifres } from './ui.jsx';
import { Barres, Nuvol, Taula } from './dades/peces.jsx';
import Junts from './dades/Junts.jsx';
import ExportExcelButton from './ExportExcel.jsx';
import TeamForm from './TeamForm.jsx';

// Un pal val més que un xut a porta: el porter no hi va arribar
const perill = (r) => r.gols * 3 + r.post * 1.5 + r.porta;
const min = (s) => Math.round(s / 60);
const barra = (l) => (l || []).filter(([, v]) => v > 0).map(([name, v]) => ({ name, v: [v] }));
const Dos = ({ children }) => <div className="grid md:grid-cols-2 gap-x-14 gap-y-5 items-start">{children}</div>;
const H3 = ({ children }) => <h3 className="font-semibold text-[15px] mb-2">{children}</h3>;

// Els apartats de sempre, tots a la vista. Es queden oberts en anar i tornar
const oberts = new Set(['golejadors']);
const APARTATS = [
  ['golejadors', 'Golejadors i assistències', '', Golejadors],
  ['jugador', 'Gols a favor i en contra per jugador', 'Amb ells al camp', PerJugador],
  ['xuts', 'Xuts', 'A porta, al pal, fora i valor', Xuts],
  ['passes', 'Passes clau i regats', '', Passes],
  ['defensa', 'Defensa', 'Recuperacions, talls, pressió i pèrdues', Defensa],
  ['impacte', 'Impacte en els gols', 'Per partit sencer, de camp i de porter', Impacte],
  ['perill', 'Creació de perill', 'Qui inventa i qui acaba', Perill],
  ['atacdef', 'Atac i defensa', 'On és cadascú', AtacDefensa],
  ['junts', 'Parelles i trios', 'Qui funciona junt', Junts],
  ['minuts', 'Minuts de camp', '', Minuts],
  ['porters', 'Porters', 'Aturades, minuts i gols encaixats', Porters],
  ['targetes', 'Targetes grogues', '', Targetes, (st) => st.yellowCards.length > 0],
  ['partits', 'Millors partits', 'Nota sobre 10', Millors],
];

// `dins`: a Stats, sense el que la portada ja ensenya
export default function Dades({ onSelectMatch, dins }) {
  const { db, format, season } = useSeason();
  const st = useMemo(() => calcGlobalStats(db, format), [db, format]);
  const [, pinta] = useState(0);
  const llista = APARTATS.filter(([, , , , hiEs]) => !hiEs || hiEs(st)), tots = llista.every(([k]) => oberts.has(k));
  const toca = (k) => { oberts.has(k) ? oberts.delete(k) : oberts.add(k); pinta(n => n + 1); };
  const totes = () => { llista.forEach(([k]) => tots ? oberts.delete(k) : oberts.add(k)); pinta(n => n + 1); };
  return (
    <div>
      {dins ? <H2 dreta={<ExportExcelButton/>} className="items-center">Totes les estadístiques</H2> : <>
        <Capcalera sub={`${season.label}, ${db.matches.length} partits`} dreta={<ExportExcelButton/>}>Estadístiques</Capcalera>
        <div className="targeta"><Xifres T={temporada(db)}/></div>
        {db.matches.length > 1 && <section className="targeta my-2.5"><H2>Forma per jornada</H2><TeamForm key={season.id} db={db} onSelectMatch={onSelectMatch}/></section>}</>}
      <div className={dins ? '' : 'targeta'}><div className="flex justify-end"><button type="button" onClick={totes} className="min-h-[44px] text-gold font-semibold">{tots ? 'Tancar-les totes' : 'Obrir-les totes'}</button></div>
      <div className="border-b border-ratlla">{llista.map(([k, t, sub, V]) => { const on = oberts.has(k); return (
        <section key={k} className="border-t border-ratlla">
          <h2><button type="button" aria-expanded={on} onClick={() => toca(k)} className="group w-full min-h-[46px] py-3 flex items-center gap-4 text-left">
            <span className="flex-1 min-w-0"><span className="block font-display font-bold text-xl md:text-3xl leading-none group-hover:text-gold transition-colors">{t}</span>{sub && <span className="block text-pols mt-1.5 leading-tight">{sub}</span>}</span>
            <ChevronDown aria-hidden className={`w-6 h-6 shrink-0 text-gold transition-transform duration-200 ${on ? 'rotate-180' : ''}`}/></button></h2>
          {on && <div className="pt-2 pb-5"><V key={season.id} db={db} st={st} format={format} onSelectMatch={onSelectMatch}/></div>}
        </section>); })}</div></div>
      <nav aria-label="Més dades" className="mt-6 flex flex-wrap gap-x-8">{[['/mapa', 'Mapa de gols'], ['/galeria', 'Galeria'], ['/mvp', 'MVP']].map(([to, l]) => <button key={to} type="button" onClick={() => goTo(to)} className="min-h-[44px] font-display font-bold text-xl hover:text-gold">{l}</button>)}</nav>
    </div>
  );
}

function Golejadors({ st }) {
  return <Dos><section><H3>Golejadors</H3><Barres rows={barra(st.topScorers)}/></section><section><H3>Assistències</H3><Barres rows={barra(st.topAssists)}/></section></Dos>;
}

const PJ = { tot: 'Els dos', favor: 'A favor', contra: 'En contra' };
function PerJugador({ st, db }) {
  const [que, setQue] = useState('tot'), gf = Object.fromEntries(st.goalsForAll), ga = Object.fromEntries(st.goalsAgainstAll);
  const dos = db.roster.map(p => ({ name: p.name, v: [gf[p.name] || 0, ga[p.name] || 0] })).filter(r => r.v[0] + r.v[1]).sort((a, b) => b.v[0] - a.v[0]);
  return (
    <section><p className="text-sorra max-w-prose">Gols que hem fet (verd) i rebut (vermell) mentre jugaven, també de porter.</p>
      <Pestanyes label="Quins gols" value={que} onChange={setQue} items={Object.entries(PJ)} className="my-4"/>
      {que === 'tot' ? <Barres rows={dos} tons={['verd', 'garnet']} quants={20} dret={r => <span className="text-xl"><span className="text-verd">{r.v[0]}</span><span className="text-pols">–</span><span className="text-garnet-clar">{r.v[1]}</span></span>}/>
        : <Barres key={que} rows={barra(Object.entries(que === 'favor' ? gf : ga).sort((a, b) => b[1] - a[1]))} tons={[que === 'favor' ? 'verd' : 'garnet']} quants={20}/>}</section>
  );
}

function filesPerill(st, db) {
  const O = (l) => Object.fromEntries(l || []), g = O(st.topScorers), a = O(st.topAssists), tot = O(st.shotsTotal), on = O(st.shotsOnTarget), pal = O(st.shotsPost), kp = O(st.keyPasses), dr = O(st.dribbles), mi = O(st.totalMinutes);
  return db.roster.map(({ name: n }) => { const porta = on[n] || 0, post = pal[n] || 0, fora = (tot[n] || 0) - porta - post; return { name: n, porta, post, fora, gols: g[n] || 0, ass: a[n] || 0, kp: kp[n] || 0, dr: dr[n] || 0, mins: mi[n] || 0, valor: (porta + post) * RATING.atac.xutPorta + fora * RATING.atac.xutFora }; }).map(r => ({ ...r, x: r.kp + r.dr, y: r.gols + r.ass, perill: perill(r) }));
}
function Xuts({ st, db }) {
  return <section><p className="text-sorra max-w-prose mb-2">Toca una columna per ordenar. «Valor» compta 0,35 gols per xut a porta o al pal i 0,1 per xut fora.</p>
    <Taula rows={filesPerill(st, db).filter(r => r.porta + r.post + r.fora + r.gols > 0).sort((p, q) => q.perill - p.perill)} cols={[{ k: 'gols', l: 'Gols' }, { k: 'porta', l: 'A porta' }, { k: 'post', l: 'Pal' }, { k: 'fora', l: 'Fora' }, { k: 'valor', l: 'Valor', fmt: coma }]}/></section>;
}
function Passes({ st }) { return <Dos><section><H3>Passes clau</H3><Barres rows={barra(st.keyPasses)}/></section><section><H3>Regats</H3><Barres rows={barra(st.dribbles)}/></section></Dos>; }
function Perill({ st, db }) {
  const nuvol = filesPerill(st, db).filter(r => r.mins > 0), mitj = (k) => Math.max(...nuvol.map(r => r[k]), 3) / 2;
  return <section><p className="text-sorra max-w-prose mb-5">Qui inventa i qui acaba. Toca una cara.</p>
        <Nuvol data={nuvol} x="x" y="y" mx={mitj('x')} my={mitj('y')} ex="Passes clau i regats" ey="Gols i assistències" racons={['Acaben', 'Ho fan tot', 'Creen']}
          detall={s => `${s.gols} gols, ${s.ass} assistències, ${s.kp} passes clau, ${s.dr} regats i ${s.porta} xuts a porta en ${min(s.mins)} minuts.`}/></section>;
}

function Defensa({ st, db }) {
  const val = (k, n) => (st.defense?.[k] || []).find(([x]) => x === n)?.[1] ?? 0;
  const rows = db.roster.map(p => ({ name: p.name, ...Object.fromEntries(DEFENSE_TYPES.map(t => [t.key, val(t.key, p.name)])) })).map(r => ({ ...r, valor: DEFENSE_TYPES.reduce((a, t) => a + r[t.key] * (DEFENSE_WEIGHT[t.key] || 0), 0) })).filter(r => DEFENSE_TYPES.some(t => r[t.key]));
  return (
    <section>{rows.length ? <><p className="text-sorra max-w-prose mb-2">«Valor» suma cada acció pel que evita, en gols. Les pèrdues perilloses no resten.</p>
        <Taula rows={rows} inicial="valor" cols={[{ k: 'valor', l: 'Valor', fmt: coma }, ...DEFENSE_TYPES.map(t => ({ k: t.key, l: t.short, title: t.hint }))]}/></> : <p className="text-sorra">D'aquesta temporada no se'n van apuntar.</p>}</section>
  );
}

function AtacDefensa({ db }) {
  const R = useMemo(() => buildRatings(db), [db]);
  const nuvol = db.roster.filter(p => R[p.name]?.rating != null).map(p => { const e = R[p.name].explica; return { name: p.name, x: e.sac.defensa.v, y: e.sac.atac.v, mx: e.sac.defensa.m, my: e.sac.atac.m, nota: R[p.name].rating, rol: R[p.name].rol, a: e.notes.atac, d: e.notes.defensa }; });
  if (!nuvol.length) return <p className="text-sorra">Encara no hi ha prou dades.</p>;
  return <section><p className="text-sorra max-w-prose mb-5">En gols equivalents per 50 minuts. Les línies són la mitjana de l'equip.</p>
        <Nuvol data={nuvol} x="x" y="y" mx={nuvol[0].mx || 0.5} my={nuvol[0].my || 0.5} ex="Defensa" ey="Atac" racons={['Davanters', 'Polivalents', 'Defenses']} detall={s => `Nota ${s.nota}${s.rol ? `, ${String(s.rol).toLowerCase()}` : ''}. Atac ${s.a ?? '–'} i defensa ${s.d ?? '–'}.`}/></section>;
}

function Impacte({ st, db, format }) {
  const [mode, setMode] = useState('camp'), M = format.totalMinutes, gk = mode === 'porter', tot = mode === 'tot';
  const O = Object.fromEntries, L = { c: O(st.minutesCamp), p: O(st.minutesPorter), fc: O(st.goalsFor), fp: O(st.goalsForGK), ac: O(st.goalsAgainst), ap: O(st.goalsAgainstGK) };
  const s = (c, p, n) => (gk ? 0 : L[c][n] || 0) + (gk || tot ? L[p][n] || 0 : 0);
  const rows = db.roster.map(({ name: n }) => { const secs = s('c', 'p', n), k = secs ? M * 60 / secs : 0; return { name: n, secs, v: [s('fc', 'fp', n) * k, s('ac', 'ap', n) * k] }; }).filter(r => r.secs >= (gk ? 600 : 1800)).sort((a, b) => (b.v[0] - b.v[1]) - (a.v[0] - a.v[1]));
  return (
    <section><p className="text-sorra max-w-prose">Gols per {M} minuts amb ells al camp. Verd, els que fem; vermell, els que rebem. Amb {gk ? 10 : 30} minuts o més.</p>
      <Pestanyes label="On jugaven" value={mode} onChange={setMode} items={[['camp', 'De camp'], ['porter', 'De porter'], ['tot', 'Tot']]} className="my-4"/>
      <Barres key={mode} rows={rows} tons={['verd', 'garnet']} quants={20} dret={r => { const d = r.v[0] - r.v[1]; return <><span className={`block text-[1.45rem] ${d > 0.05 ? 'text-verd' : d < -0.05 ? 'text-garnet-clar' : ''}`}>{d > 0 ? '+' : ''}{coma(d)}</span><span className="font-sans font-normal text-sm text-pols">{coma(r.v[0])} a {coma(r.v[1])}</span></>; }}/></section>
  );
}

function Minuts({ st }) { return <Barres rows={barra(st.minutesCamp)} tons={['crema']} quants={20} fmt={v => `${min(v)}'`}/>; }
function Targetes({ st }) { return <Barres rows={barra(st.yellowCards)}/>; }

function Millors({ db, onSelectMatch }) {
  const notes = db.matches.map(m => ({ m, r: calcMatchRating(m) })).sort((a, b) => b.r.nota - a.r.nota);
  return (
      <section><p className="text-sorra max-w-prose mb-4">Compta el resultat, atac, defensa (gols i xuts seus a porta) i porter.</p>
        <ol className="md:columns-2 md:gap-14">{notes.map(({ m, r }) => { const x = marcador(m); return (
          <li key={m.id} className="break-inside-avoid"><button type="button" onClick={() => onSelectMatch(m)} className="group w-full min-h-[46px] border-t border-ratlla grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 text-left">
            <b className="font-display font-extrabold text-[1.45rem] tabular-nums">{coma(r.nota)}</b><span className="min-w-0 leading-tight"><span className="block font-semibold text-[15px] truncate group-hover:text-gold transition-colors">{m.opponent}</span><span className="text-pols">J{jn(m)}, {r.label.toLowerCase()}</span></span>
            <span className={`font-display font-bold text-[1.45rem] tabular-nums ${COLOR_R[x.r]}`}>{x.gf}–{x.ga}</span></button></li>); })}</ol></section>
  );
}

function Porters({ st }) {
  return <Dos>{[['Aturades', st.saves], ['Minuts a la porteria', st.minutesPorter, v => `${min(v)}'`, 'crema'], ['Gols encaixats', st.goalsAgainstGK, String, 'garnet'], ['Gols de l\'equip amb ells de porter', st.goalsForGK]].filter(([, l]) => l.some(([, v]) => v > 0)).map(([t, l, f, c]) =>
    <section key={t}><H3>{t}</H3><Barres rows={barra(l)} fmt={f} tons={[c || 'gold']}/></section>)}</Dos>;
}
