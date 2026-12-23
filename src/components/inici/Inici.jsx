// La portada: què ve, què ha passat i qui destaca. Tot surt del que ja hi ha apuntat
import React, { useMemo } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { useSeason } from '../../SeasonContext.jsx';
import { calcGlobalStats } from '../../utils.js';
import { goTo } from '../../router.js';
import { COLOR_R, PARAULA, coma, fites, golejadorsDe, jn, marcador, ordinal, previa, proper, quan, temporada } from '../../portada.js';
import { Boto, Cara, Escut, Foto, H2, NOSALTRES, Ratlles, Resultat, equipPerNom } from '../ui.jsx';
import Evolucio from '../Evolucio.jsx';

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
      {next ? <Cartell db={db} next={next}/> : <Resum season={season} T={T} n={db.matches.length}/>}
      {last && <Ultim m={last} sn={sn} minuts={format.totalMinutes}/>}
      <Destacats st={st} by={by} db={db}/>
      <div className="grid md:grid-cols-2 gap-14 md:gap-12 items-start">
        <Lliga db={db}/>
        {season.id === 's3' && <Fites F={F}/>}
      </div>
      <Temporada db={db} T={T}/>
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
          <p className="text-lg text-crema"><b className="text-gold font-bold">{q.falta}</b>, {q.dia} {q.num} {q.mes}</p>
          <h1 className="font-display font-black uppercase leading-[0.84] text-[clamp(4.25rem,23vw,9.5rem)] md:text-[clamp(5rem,11vw,9.5rem)] mt-2 text-balance">{next.opponent}</h1>
          <p className="font-display font-bold text-4xl md:text-5xl mt-3"><span className="text-gold tabular-nums">{q.hora}</span> al Velòdrom</p>
          {P && <p className="mt-4 max-w-[38ch] text-[17px] leading-snug">Van a la {ordinal(P.eq.pos, true)} posició i fan {coma(P.eq.gf / (P.eq.pj || 1))} gols per partit.{abans ? ` L'últim cop: ${abans.n}–${abans.e}, ${PARAULA[abans.n > abans.e ? 'V' : abans.n < abans.e ? 'D' : 'E'].toLowerCase()}.` : ''}</p>}
          {rival && <Boto className="mt-7 w-full sm:w-auto" onClick={() => goTo('/rivals/' + rival.slug)}>Preparar el partit <ArrowRight className="w-[18px] h-[18px]"/></Boto>}
        </div>
      </div>
    </section>
  );
}

function Resum({ season, T, n }) {
  return (
    <section className="relative -mx-4 -mt-5 md:mx-0 md:mt-0 md:rounded-2xl overflow-hidden bg-ink-950 px-4 md:px-12 py-12 md:py-16">
      <Ratlles className="absolute inset-x-0 bottom-0 h-[85%] md:[--w:44px]"/><div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 to-ink-950/0"/>
      <div className="relative"><p className="text-lg">{season.period}</p><h1 className="font-display font-black uppercase leading-[0.84] text-[clamp(4.25rem,23vw,9.5rem)] mt-2">{season.label}</h1>
        <p className="mt-4 text-[17px]">{n} partits: {T.v} victòries, {T.e} {T.e === 1 ? 'empat' : 'empats'} i {T.d} derrotes.</p></div>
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
          <Resultat m={m} className="block !font-black text-[clamp(6rem,33vw,11rem)] leading-[0.82] mt-3 -ml-0.5"/>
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

function Temporada({ db, T }) {
  return (
    <section>
      <H2>{T.v} victòries, {T.e} {T.e === 1 ? 'empat' : 'empats'}, {T.d} derrotes</H2>
      <p className="text-sorra">{T.gf} gols a favor i {T.ga} en contra.</p>
      <ul className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 md:gap-x-10">
        {[...db.matches].reverse().map(m => { const x = marcador(m); return (
          <li key={m.id}><button type="button" onClick={() => partit(m)} className="group w-full border-t border-ratlla py-3 text-left">
            <span className={`block font-display font-black text-5xl leading-none tabular-nums ${COLOR_R[x.r]}`}>{x.gf}–{x.ga}</span>
            <span className="block mt-1.5 text-[15px] truncate group-hover:text-gold transition-colors"><span className="text-pols">J{jn(m)}</span> {m.opponent}</span></button></li>); })}
      </ul>
      <Boto tone="quiet" className="mt-7 w-full sm:w-auto" onClick={() => goTo('/dades')}>Totes les estadístiques</Boto>
    </section>
  );
}
