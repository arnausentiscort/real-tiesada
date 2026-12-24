// La portada: què ve, què ha passat i qui destaca. Tot surt del que ja hi ha apuntat
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ChevronRight } from 'lucide-react';
import { useSeason } from '../../SeasonContext.jsx';
import { calcGlobalStats } from '../../utils.js';
import { goTo } from '../../router.js';
import { COLOR_R, PARAULA, coma, fites, golejadorsDe, jn, marcador, ordinal, previa, proper, quan, temporada } from '../../portada.js';
import { Boto, Cara, Escut, Foto, H2, NOSALTRES, Ratlles, Resultat, Xifres, equipPerNom } from '../ui.jsx';
import Evolucio from '../Evolucio.jsx';
import TeamForm from '../TeamForm.jsx';

const Dades = lazy(() => import('../Dades.jsx'));

const llista = (l) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} i ${l.at(-1)}`;
const partit = (m) => goTo('/partit/' + encodeURIComponent(m.id));
const fitxa = (n) => goTo('/plantilla/' + encodeURIComponent(n));

export default function Inici() {
  const { db, format, season } = useSeason();
  const { st, next, T, F } = useMemo(() => ({ st: calcGlobalStats(db, format), next: proper(db), T: temporada(db), F: fites(db) }), [db, format]);
  const by = (n) => db.roster.find(p => p.name === n), sn = (n) => by(n)?.shirtName || n?.toUpperCase();
  const last = db.matches.at(-1);
  return (
    <div className="space-y-14 md:space-y-20">
      <div>
        {next ? <Cartell db={db} next={next}/> : <Resum season={season} T={T} n={db.matches.length}/>}
        {next && <Despres db={db} next={next}/>}
      </div>
      {last && <Cami db={db} season={season} T={T}/>}
      {last && <Ultim m={last} sn={sn} minuts={format.totalMinutes}/>}
      {db.matches.length > 1 && <section><H2>Forma per jornada</H2><TeamForm key={season.id} db={db} onSelectMatch={partit}/></section>}
      <Destacats st={st} by={by} db={db}/>
      <div id="estadistiques" className="scroll-mt-20"><Suspense fallback={<div className="min-h-[900px]"/>}><Dades dins onSelectMatch={partit}/></Suspense></div>
      <div className="grid md:grid-cols-2 gap-14 md:gap-12 items-start">
        <Lliga db={db}/>
        {season.id === 's3' && <Fites F={F}/>}
      </div>
      <Partits db={db}/>
    </div>
  );
}

function Cartell({ db, next }) {
  const q = quan(next.date), rival = equipPerNom(db.rivals, next.opponent), P = rival && previa(db.rivals, rival.slug);
  const abans = P?.cara.at(-1);
  return (
    <section aria-label="Pròxim partit" className="relative -mx-4 -mt-5 md:mx-0 md:mt-0 md:rounded-2xl overflow-hidden bg-ink-950 px-4 md:px-12 pt-7 pb-9 md:py-14">
      <Ratlles className="absolute inset-x-0 bottom-0 h-[85%] md:[--w:44px]"/>
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-ink-950/40 to-ink-950/0"/>
      <div className="relative grid md:grid-cols-[1fr_auto] md:items-center gap-x-10">
        <div className="md:order-2 flex items-center gap-7 md:gap-10 mb-8 md:mb-0">
          <Escut equip={NOSALTRES} size={112} className="md:!w-[190px] md:!h-[210px]"/>
          <Escut equip={rival || { nom: next.opponent }} size={112} className="md:!w-[190px] md:!h-[190px]"/>
        </div>
        <div>
          <p className="text-lg text-crema">{next.jornada}, {next.isHome ? 'local' : 'visitant'}</p>
          <p className="font-display font-extrabold text-3xl md:text-4xl leading-none mt-3 text-garnet-clar">Real Tiesada contra</p>
          <h1 className="font-display font-black uppercase leading-[0.84] text-[clamp(4.25rem,23vw,9.5rem)] md:text-[clamp(5rem,11vw,9.5rem)] mt-1 text-balance">{next.opponent}</h1>
          <p className="font-display font-bold text-3xl md:text-4xl mt-3 leading-none">{q.dia[0].toUpperCase() + q.dia.slice(1)} {q.num} {q.mes}, <span className="text-gold tabular-nums">{q.hora}</span> al Velòdrom</p>
          <CompteEnrere iso={next.date}/>
          {P && <p className="mt-4 max-w-[38ch] text-[17px] leading-snug">Van a la {ordinal(P.eq.pos, true)} posició i fan {coma(P.eq.gf / (P.eq.pj || 1))} gols per partit.{abans ? ` L'últim cop: ${abans.n}–${abans.e}, ${PARAULA[abans.n > abans.e ? 'V' : abans.n < abans.e ? 'D' : 'E'].toLowerCase()}.` : ''}</p>}
          {rival && <Boto className="mt-7 w-full sm:w-auto" onClick={() => goTo('/rivals/' + rival.slug)}>Preparar el partit <ArrowRight className="w-[18px] h-[18px]"/></Boto>}
        </div>
      </div>
    </section>
  );
}

// Dies, hores, minuts i segons que falten
function CompteEnrere({ iso }) {
  const [ara, setAra] = useState(Date.now);
  useEffect(() => { const t = setInterval(() => setAra(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.floor((new Date(iso) - ara) / 1000);
  if (s <= 0) return <p className="mt-5 text-lg font-semibold text-verd">S'està jugant o tot just s'ha acabat</p>;
  return (
    <div role="timer" aria-live="off" aria-label={`Falten ${Math.floor(s / 86400)} dies`} className="mt-5 flex gap-5 md:gap-7">
      {[[Math.floor(s / 86400), 'dies'], [Math.floor(s / 3600) % 24, 'hores'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'seg']].map(([v, l]) =>
        <span key={l} className="min-w-[2.9rem]"><b className="block font-display font-black text-5xl md:text-6xl leading-[0.85] tabular-nums text-gold">{String(v).padStart(2, '0')}</b><span className="block mt-1 text-sorra">{l}</span></span>)}
    </div>
  );
}

function Despres({ db, next }) {
  const l = (db.calendar || []).filter(c => new Date(c.date) > new Date(next.date)).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 3);
  if (!l.length) return null;
  return (
    <ul className="mt-4 grid md:grid-cols-3 md:gap-x-8">{l.map(c => { const q = quan(c.date); return (
      <li key={c.jornada}><button type="button" onClick={() => goTo('/calendari')} className="group w-full min-h-[56px] border-b border-ratlla flex items-center gap-3 text-left">
        <Escut equip={equipPerNom(db.rivals, c.opponent) || { nom: c.opponent }} size={28}/><span className="flex-1 min-w-0 font-semibold truncate group-hover:text-gold transition-colors">{c.opponent}</span><span className="text-sorra whitespace-nowrap tabular-nums">{q.num} {q.mes}, {q.hora}</span></button></li>); })}</ul>
  );
}

// La temporada d'un cop d'ull: una bola per jornada
const BOLA = { V: 'border-verd text-verd bg-verd/10', E: 'border-gold text-gold bg-gold/10', D: 'border-garnet-clar text-garnet-clar bg-garnet/10' };
function Cami({ db, season, T }) {
  const ref = useRef(null), jugats = db.matches;
  const queden = (db.calendar || []).filter(c => new Date(c.date) > new Date() && !jugats.some(m => m.jornada === c.jornada)).sort((a, b) => new Date(a.date) - new Date(b.date));
  useEffect(() => { const c = ref.current, u = c?.querySelector('[data-ultim]'); if (u) c.scrollLeft = u.offsetLeft - c.offsetLeft - c.clientWidth / 2 + u.offsetWidth / 2; }, [db]);
  return (
    <section>
      <H2 dreta={<span className="text-sorra">{season.period}</span>}>{season.id === 's3' ? <>{season.label}<span className="text-garnet-clar">, temporada actual</span></> : 'Com va anar'}</H2>
      <div className="mt-6"><Xifres T={T}/></div>
      <Boto tone="quiet" className="mt-6 w-full sm:w-auto" onClick={() => document.getElementById('estadistiques')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>Totes les estadístiques <ArrowDown className="w-[18px] h-[18px]"/></Boto>
      <ol ref={ref} data-noswipe className="relative mt-8 -mx-4 px-4 md:mx-0 md:px-0 flex overflow-x-auto no-scrollbar">
        {jugats.map((m, i) => { const x = marcador(m); return (
          <li key={m.id} data-ultim={i === jugats.length - 1 || undefined} className="relative shrink-0 w-[78px] text-center">
            <span aria-hidden className="absolute left-0 right-0 top-[30px] h-px bg-ratlla"/>
            <button type="button" onClick={() => partit(m)} aria-label={`${m.jornada}, ${m.opponent}, ${PARAULA[x.r].toLowerCase()} ${x.gf} a ${x.ga}`} className="relative w-full group">
              <span className="block w-[62px] mx-auto rounded-full bg-ink-900"><span className={`h-[62px] rounded-full border-2 flex items-center justify-center font-display font-extrabold text-2xl tabular-nums transition-transform group-hover:scale-105 ${BOLA[x.r]}`}>{x.gf}–{x.ga}</span></span>
              <span className="block mt-2 text-sm font-semibold">J{jn(m)}</span><span className="block text-[13px] text-pols truncate px-1">{m.opponent}</span></button></li>); })}
        {queden.map(c => (
          <li key={c.jornada} className="relative shrink-0 w-[78px] text-center"><span aria-hidden className="absolute left-0 right-0 top-[30px] h-px bg-ratlla"/>
            <span className="relative block w-[62px] mx-auto rounded-full bg-ink-900"><span className="h-[62px] rounded-full border-2 border-dashed border-ink-600 flex items-center justify-center font-display font-bold text-lg text-pols tabular-nums">{new Date(c.date).getDate()}/{new Date(c.date).getMonth() + 1}</span></span>
            <span className="block mt-2 text-sm font-semibold text-pols">J{jn(c)}</span><span className="block text-[13px] text-pols truncate px-1">{c.opponent}</span></li>))}
      </ol>
    </section>
  );
}

function Resum({ season, T, n }) {
  return (
    <section className="relative -mx-4 -mt-5 md:mx-0 md:mt-0 md:rounded-2xl overflow-hidden bg-ink-950 px-4 md:px-12 py-12 md:py-16">
      <Ratlles className="absolute inset-x-0 bottom-0 h-[85%] md:[--w:44px]"/><div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 to-ink-950/0"/>
      <div className="relative"><p className="text-lg">{season.period}</p><h1 className="font-display font-black uppercase leading-[0.84] text-[clamp(4.25rem,23vw,9.5rem)] mt-2">{season.label}</h1>
        <p className="mt-4 text-[17px]">{n} partits jugats.</p></div>
    </section>
  );
}

function Ultim({ m, sn, minuts }) {
  const { r } = marcador(m), gols = golejadorsDe(m);
  return (
    <section>
      <button type="button" onClick={() => partit(m)} className="group w-full text-left grid md:grid-cols-[auto_1fr] gap-x-12 gap-y-5 items-end">
        <span>
          <span className="block text-sorra">{PARAULA[r]} contra {m.opponent}, {m.jornada.toLowerCase()}</span>
          <Resultat m={m} className="block !font-black text-[clamp(5rem,25vw,9rem)] leading-[0.82] mt-3 -ml-0.5"/>
        </span>
        <span className="block min-w-0">
          <Evolucio match={m} minuts={minuts} alt={110}/>
          <span className="flex items-center justify-between gap-4 mt-3"><span className="text-[17px]">{gols.length ? <>Gols de {llista(gols.map(([n, c]) => sn(n) + (c > 1 ? ` (${c})` : '')))}</> : 'Sense gols nostres'}</span>
            <span className="text-gold font-semibold inline-flex items-center gap-1 whitespace-nowrap min-h-[44px]">El partit <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1"/></span></span>
        </span>
      </button>
    </section>
  );
}

function Destacats({ st, by, db }) {
  const gk = db.startingKeeper || st.minutesPorter[0]?.[0], g0 = st.topScorers[0]?.[0];
  const ass = st.topAssists.find(([n]) => n !== g0 && n !== gk);
  const trio = [ass && [ass[0], ass[1], 'assistències'], st.topScorers[0] && [...st.topScorers[0], 'gols'], gk && [gk, st.saves.find(([n]) => n === gk)?.[1] || 0, 'aturades']].filter(Boolean);
  if (trio.length < 3) return null;
  return (
    <section aria-label="Els que manen" className="relative -mx-4 md:mx-0 md:rounded-2xl bg-black overflow-hidden isolate">
      <div className="grid grid-cols-3">
        {trio.map(([n, v, l], i) => { const p = by(n), mig = i === 1; return (
          <button key={n} type="button" onClick={() => fitxa(n)} className="group relative h-[330px] md:h-[500px] overflow-hidden text-left">
            <Foto p={p} className={`absolute inset-x-0 bottom-0 w-full transition-transform duration-500 ease-out group-hover:scale-[1.03] origin-bottom ${mig ? 'h-full' : 'h-[88%]'}`} pos="50% 0%"/>
            <span className="absolute inset-x-0 bottom-0 pt-24 pb-4 px-3 md:p-6 md:pt-32 bg-gradient-to-t from-black via-black/80 to-transparent">
              <b className={`block font-display font-black leading-[0.85] tabular-nums ${mig ? 'text-gold text-7xl md:text-9xl' : 'text-crema text-6xl md:text-8xl'}`}>{v}</b>
              <span className="block font-display font-bold text-xl md:text-3xl leading-none mt-1 truncate">{p?.shirtName}</span><span className="text-sm md:text-base text-sorra">{l}</span>
            </span>
          </button>); })}
      </div>
    </section>
  );
}

function Lliga({ db }) {
  const E = db.rivals?.equips || (db.classification || []).map(e => ({ ...e, nom: e.equipo, nosaltres: e.esNosaltres }));
  const i = E.findIndex(e => e.nosaltres);
  if (i < 0) return null;
  const nos = E[i], ini = Math.max(0, Math.min(E.length - 4, i - 2)), veins = E.slice(ini, ini + 4), dalt = E[i - 1];
  return (
    <section>
      <H2 dreta={<button onClick={() => goTo('/classificacio')} className="text-gold font-semibold min-h-[44px]">Taula sencera</button>}>{i === 0 ? 'Primers' : `A ${dalt.pts - nos.pts === 1 ? '1 punt' : `${dalt.pts - nos.pts} punts`} del ${ordinal(dalt.pos)}`}</H2>
      <ol>{veins.map(e => (
        <li key={e.nom} className={`grid grid-cols-[1.75rem_2rem_1fr_auto] items-center gap-2 min-h-[56px] border-t border-ratlla ${e.nosaltres ? 'text-gold' : ''}`}>
          <span className="font-display font-bold text-xl tabular-nums">{e.pos}</span><Escut equip={e} size={26}/><span className="font-semibold text-[17px] truncate">{e.nom}</span><span className="font-display font-bold text-2xl tabular-nums">{e.pts}</span></li>))}</ol>
    </section>
  );
}

function Fites({ F }) {
  if (!F.length) return null;
  return (
    <section>
      <H2 className="min-h-[44px] items-center">A tocar</H2>
      <ul>{F.slice(0, 4).map(({ p, k, v, next, falten }) => (
        <li key={p.id + k}><button type="button" onClick={() => fitxa(p.name)} className="w-full min-h-[56px] py-2 border-t border-ratlla flex items-center gap-3 text-left">
          <Cara p={p} size={40}/><span className="flex-1 leading-tight"><b className="font-display text-xl">{p.shirtName}</b><span className="block text-sorra">Porta {v} {k} amb el Real Tiesada</span></span>
          <span className="text-right leading-none"><b className="font-display text-3xl text-gold tabular-nums">{falten}</b><span className="block text-sm text-sorra mt-1">per a {next}</span></span></button></li>))}</ul>
    </section>
  );
}

function Partits({ db }) {
  return (
    <section>
      <H2>Partits</H2>
      <ul className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 md:gap-x-10">
        {[...db.matches].reverse().map(m => { const x = marcador(m); return (
          <li key={m.id}><button type="button" onClick={() => partit(m)} className="group w-full border-t border-ratlla py-3 text-left">
            <span className={`block font-display font-black text-5xl leading-none tabular-nums ${COLOR_R[x.r]}`}>{x.gf}–{x.ga}</span>
            <span className="block mt-1.5 text-[15px] truncate group-hover:text-gold transition-colors"><span className="text-pols">J{jn(m)}</span> {m.opponent}</span></button></li>); })}
      </ul>
    </section>
  );
}
