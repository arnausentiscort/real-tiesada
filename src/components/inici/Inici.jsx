// La portada: què ve, què ha passat i qui destaca. Tot surt del que ja hi ha apuntat
import React, { Suspense, lazy, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useSeason } from '../../SeasonContext.jsx';
import { calcGlobalStats } from '../../utils.js';
import { goTo } from '../../router.js';
import { COLOR_R, PARAULA, fites, golejadorsDe, jn, marcador, previa, proper, quan, temporada } from '../../portada.js';
import { calcRating, ratingStats } from '../playerRating.js';
import { Cara, Escut, Forma, H2, Resultat, equipPerNom } from '../ui.jsx';
import Evolucio from '../Evolucio.jsx';
import TeamForm from '../TeamForm.jsx';

const Dades = lazy(() => import('../Dades.jsx'));

const partit = (m) => goTo('/partit/' + encodeURIComponent(m.id));
const fitxa = (n) => goTo('/plantilla/' + encodeURIComponent(n));

export default function Inici() {
  const { db, format, season } = useSeason();
  const { st, next, T, F } = useMemo(() => ({ st: calcGlobalStats(db, format), next: proper(db), T: temporada(db), F: fites(db) }), [db, format]);
  const by = (n) => db.roster.find(p => p.name === n), last = db.matches.at(-1);
  const E = db.rivals?.equips || (db.classification || []).map(e => ({ ...e, nom: e.equipo, nosaltres: e.esNosaltres }));
  return (
    <div className="space-y-2.5 md:space-y-4">
      {next ? <Franja db={db} next={next}/> : <Resum season={season} n={db.matches.length}/>}
      {last && <Balanc T={T} nos={E.find(e => e.nosaltres)}/>}
      {/* Al mòbil, una columna en l'ordre de cada peça; a l'ordinador, dues */}
      <div className="flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-4 md:items-start">
        <div className="contents md:block md:space-y-4">
          <Destacats st={st} by={by} db={db}/>
          <Lliga E={E}/>
        </div>
        <div className="contents md:block md:space-y-4">
          <Jornades db={db}/>
          {last && <Ultim m={last} by={by} minuts={format.totalMinutes}/>}
          {season.id === 's3' && <Fites F={F}/>}
        </div>
      </div>
      {db.matches.length > 1 && <section className="targeta"><H2>Forma per jornada</H2><TeamForm key={season.id} db={db} onSelectMatch={partit}/></section>}
      <div id="estadistiques" className="targeta scroll-mt-20"><Suspense fallback={<div className="min-h-[900px]"/>}><Dades dins onSelectMatch={partit}/></Suspense></div>
    </div>
  );
}

function Franja({ db, next }) {
  const q = quan(next.date), rival = equipPerNom(db.rivals, next.opponent), abans = rival && previa(db.rivals, rival.slug)?.cara.at(-1);
  const h = Math.max(0, Math.floor((new Date(next.date) - Date.now()) / 3600000));
  return (
    <button type="button" onClick={() => goTo(rival ? '/rivals/' + rival.slug : '/calendari')} aria-label={`Pròxim partit, ${next.opponent}, ${q.dia} ${q.num} ${q.mes} a les ${q.hora}`}
      className="fosc franja w-full rounded-2xl px-3 md:px-6 py-2.5 md:py-5 flex items-center gap-3 md:gap-5 text-left">
      <Escut equip={rival || { nom: next.opponent }} size={46} className="md:!w-20 md:!h-20"/>
      <span className="flex-1 min-w-0"><b className="block font-display font-black text-[1.7rem] md:text-5xl leading-none truncate">{next.opponent}</b>
        <span className="block text-[13.5px] md:text-lg text-white/85 mt-0.5">{next.jornada.replace('Jornada ', 'J')}, {q.dia} {q.num} {q.mes}, {q.hora}</span></span>
      <span className="text-right shrink-0"><b className="block font-display font-black text-[1.45rem] md:text-4xl leading-none tabular-nums">{h >= 48 ? `${Math.floor(h / 24)} dies` : h > 0 ? `${h} h` : 'Ara'}</b>
        <span className="block text-[13.5px] md:text-lg text-white/85 mt-0.5">{abans ? <>Anada <b>{abans.n}–{abans.e}</b></> : next.isHome ? 'Local' : 'Visitant'}</span></span>
    </button>
  );
}

const Resum = ({ season, n }) => <section className="fosc franja rounded-2xl px-4 md:px-6 py-3 md:py-5 flex items-baseline justify-between"><h1 className="font-display font-black text-3xl md:text-5xl leading-none">{season.label}</h1><p className="text-white/85">{season.period}, {n} partits</p></section>;

const Balanc = ({ T, nos }) => (
  <dl className="targeta !px-1 !py-2 grid grid-cols-6 text-center">{[[T.v, 'guanyats', 'text-verd'], [T.e, T.e === 1 ? 'empat' : 'empats', 'text-empat'], [T.d, 'perduts', 'text-garnet-clar'], [T.gf, 'a favor', ''], [T.ga, 'en contra', ''], nos ? [nos.pts, 'punts', ''] : [T.gf - T.ga, 'diferència', '']].map(([v, l, c]) =>
    <div key={l} className="flex flex-col-reverse"><dt className="text-[12px] md:text-base text-sorra leading-tight">{l}</dt><dd className={`font-display font-black text-[1.7rem] md:text-5xl leading-none tabular-nums ${c}`}>{v}</dd></div>)}</dl>
);

// Els cinc primers de cada cosa, amb la cara
function Destacats({ st, by, db }) {
  const [que, setQue] = useState('gols');
  const R = useMemo(() => ratingStats(st), [st]);
  const L = { gols: st.topScorers, assist: st.topAssists, nota: db.roster.filter(p => p.status !== 'baixa').map(p => [p.name, calcRating(p, R, db)]).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]) };
  if (!L.gols.length) return null;
  return (
    <section className="targeta order-1" aria-label="Els primers">
      <div role="group" aria-label="Què vols veure" className="flex gap-1.5 -mt-0.5 mb-2">{[['gols', 'Golejadors'], ['assist', 'Assistències'], ['nota', 'Nota']].map(([k, l]) =>
        <button key={k} type="button" aria-pressed={que === k} onClick={() => setQue(k)} className={`relative min-h-[34px] px-3 rounded-lg text-[14px] font-semibold after:absolute after:-inset-y-1.5 after:inset-x-0 ${que === k ? 'bg-crema text-ink-850' : 'bg-ink-800 text-sorra'}`}>{l}</button>)}</div>
      <ol className="grid grid-cols-5 gap-1">{L[que].slice(0, 5).map(([n, v]) => { const p = by(n); return (
        <li key={n}><button type="button" onClick={() => p && fitxa(n)} className="block w-full text-center"><Cara p={p || { name: n }} size={54} className="block mx-auto"/>
          <b className="block font-display font-black text-[1.6rem] md:text-3xl leading-none mt-1 tabular-nums">{v}</b><span className="block text-[12px] md:text-sm font-semibold leading-tight truncate">{(p?.shirtName || n).split(' ')[0]}</span></button></li>); })}</ol>
    </section>
  );
}

// Totes les jornades, jugades i per jugar
const VORA = { V: 'border-verd', E: 'border-empat', D: 'border-garnet-clar' };
function Jornades({ db }) {
  const C = (db.calendar || []).filter(c => !db.matches.some(m => m.jornada === c.jornada) && new Date(c.date) > new Date(Date.now() - 3 * 3600000));
  const tot = [...db.matches, ...C].sort((a, b) => jn(a) - jn(b));
  if (!tot.length) return null;
  return (
    <section className="targeta order-2"><H2 dreta={<Mes to="/calendari">Calendari</Mes>}>Jornades</H2>
      <ol className="grid grid-cols-8 gap-1">{tot.map(m => { const x = m.result && marcador(m), r = equipPerNom(db.rivals, m.opponent), d = !x && new Date(m.date); return (
        <li key={m.jornada}><button type="button" onClick={() => x ? partit(m) : goTo(r ? '/rivals/' + r.slug : '/calendari')} aria-label={x ? `${m.jornada}, ${m.opponent}, ${PARAULA[x.r].toLowerCase()} ${x.gf} a ${x.ga}` : `${m.jornada}, ${m.opponent}, per jugar`}
          className={`w-full rounded-lg pt-1 pb-1 bg-ink-900 border-b-[3px] text-center ${x ? VORA[x.r] : 'border-transparent'}`}>
          <span className="block text-[11px] leading-none text-pols">J{jn(m)}</span><Escut equip={r || { nom: m.opponent }} size={20} className="mx-auto my-1"/>
          <b className={`block font-display font-extrabold leading-none tabular-nums whitespace-nowrap ${x ? `text-[17px] ${COLOR_R[x.r]}` : 'text-[15px] text-sorra'}`}>{x ? `${x.gf}–${x.ga}` : `${d.getDate()}/${d.getMonth() + 1}`}</b></button></li>); })}</ol>
    </section>
  );
}

const Mes = ({ to, children }) => <button type="button" onClick={() => goTo(to)} className="relative text-gold font-semibold text-[14px] after:absolute after:-inset-3">{children}</button>;

function Lliga({ E }) {
  if (!E.length) return null;
  return (
    <section className="targeta order-3"><H2 dreta={<Mes to="/classificacio">Taula sencera</Mes>}>Classificació</H2>
      <ol>{E.map(e => { const dg = e.gf - e.gc; return (
        <li key={e.nom}><button type="button" onClick={() => goTo(e.nosaltres || !e.slug ? '/classificacio' : '/rivals/' + e.slug)}
          className={`w-full min-h-[32px] md:min-h-[42px] grid grid-cols-[1.1rem_1.5rem_minmax(0,1fr)_auto_2rem_1.6rem] items-center gap-2 border-t border-ratlla text-left text-[14px] md:text-base ${e.nosaltres ? 'text-gold font-bold' : ''}`}>
          <span className="tabular-nums">{e.pos}</span><Escut equip={e} size={21}/><span className="truncate">{e.nom}</span><Forma forma={e.forma}/><span className="text-right tabular-nums text-sorra font-normal">{dg > 0 ? '+' : dg < 0 ? '−' : ''}{Math.abs(dg)}</span><b className="font-display font-extrabold text-[1.15rem] md:text-xl text-right tabular-nums">{e.pts}</b></button></li>); })}</ol>
    </section>
  );
}

function Ultim({ m, by, minuts }) {
  const { r } = marcador(m), gols = golejadorsDe(m);
  return (
    <section className="targeta order-4"><button type="button" onClick={() => partit(m)} className="w-full text-left">
      <span className="flex items-center gap-3"><span className="flex-1 min-w-0"><b className="block font-display font-bold text-xl md:text-2xl leading-none truncate">{m.opponent}</b><span className="block text-[14px] text-sorra mt-0.5">{PARAULA[r]}, {m.jornada.toLowerCase()}</span></span>
        <Resultat m={m} className="!font-black text-[2.4rem] md:text-5xl leading-none"/><ChevronRight aria-hidden className="w-5 h-5 text-pols -ml-1"/></span>
      <Evolucio match={m} minuts={minuts} alt={56} className="mt-2"/>
      {gols.length > 0 && <span className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2">{gols.map(([n, c]) => <span key={n} className="flex items-center gap-1.5 text-[14px] font-semibold">{by(n) && <Cara p={by(n)} size={24}/>}{by(n)?.shirtName || n}{c > 1 && ` ×${c}`}</span>)}</span>}
    </button></section>
  );
}

function Fites({ F }) {
  if (!F.length) return null;
  return (
    <section className="targeta order-5">
      <H2>A tocar</H2>
      <ul>{F.slice(0, 4).map(({ p, k, v, next, falten }) => (
        <li key={p.id + k}><button type="button" onClick={() => fitxa(p.name)} className="w-full min-h-[46px] py-1 border-t border-ratlla flex items-center gap-3 text-left">
          <Cara p={p} size={34}/><span className="flex-1 leading-tight"><b className="font-display text-[1.1rem] leading-none">{p.shirtName}</b><span className="block text-[14px] text-sorra">Porta {v} {k} amb el Real Tiesada</span></span>
          <span className="text-right leading-none"><b className="font-display text-[1.6rem] leading-none text-gold tabular-nums">{falten}</b><span className="block text-[12.5px] text-sorra">per a {next}</span></span></button></li>))}</ul>
    </section>
  );
}
