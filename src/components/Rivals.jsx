import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { useSeason } from '../SeasonContext.jsx';
import { goTo } from '../router.js';
import { COLOR_R, PARAULA, coma, nomTram, ordinal, previa, quan } from '../portada.js';
import { Capcalera, Escut, Forma, H2, Ratlles, Tornar, equipPerNom } from './ui.jsx';

export { Escut, equipPerNom };

// Resultat d'un partit vist des d'un equip
const vist = (p, slug) => { const m = p.a === slug ? p.ga : p.gb, s = p.a === slug ? p.gb : p.ga; return { m, s, r: m > s ? 'V' : m < s ? 'D' : 'E' }; };

export default function Rivals({ slug }) {
  const { db } = useSeason();
  const R = db.rivals;
  if (!R) return <div><Capcalera>Rivals</Capcalera><p className="py-10 text-sorra text-[15px]">D'aquesta temporada no hi ha dades dels rivals.</p></div>;
  return slug && R.equips.some(e => e.slug === slug) ? <Fitxa R={R} slug={slug} db={db}/> : <Llista R={R}/>;
}

function Llista({ R }) {
  const nos = R.equips.find(e => e.nosaltres);
  return (
    <div>
      <Capcalera sub={`Tot el que diuen les actes fins a la jornada ${R.jornada}`}>Rivals</Capcalera>
      <ul className="targeta grid md:grid-cols-2 md:gap-x-12">
        {R.equips.filter(e => !e.nosaltres).map(e => {
          const nostres = R.partits.filter(p => p.ga != null && [p.a, p.b].includes(e.slug) && [p.a, p.b].includes(nos.slug));
          return (
            <li key={e.slug}><button type="button" onClick={() => goTo('/rivals/' + e.slug)} className="group w-full min-h-[56px] py-1.5 border-t border-ratlla flex items-center gap-4 text-left hover:bg-ink-850 transition-colors">
              <Escut equip={e} size={42}/>
              <span className="flex-1 min-w-0"><b className="block font-display text-[1.45rem] leading-none truncate">{e.nom}</b><span className="block text-sorra mt-1">{ordinal(e.pos)}, {e.pts} punts <Forma forma={e.forma} className="ml-1.5"/></span></span>
              <span className="flex gap-2.5 text-right leading-none">{nostres.map(p => { const x = vist(p, nos.slug); return <span key={p.id} className={`block font-display font-bold text-xl tabular-nums ${COLOR_R[x.r]}`}>{x.m}–{x.s}</span>; })}{!nostres.length && <span className="text-pols">per jugar</span>}</span>
              <ChevronRight className="w-5 h-5 text-pols transition-transform group-hover:translate-x-0.5"/></button></li>);
        })}
      </ul>
      <p className="text-pols mt-5">Els marcadors de la dreta són els nostres partits contra ells.</p>
    </div>
  );
}

// La prèvia: el que l'acta diu d'ells, posat per preparar el partit
function Fitxa({ R, slug, db }) {
  const P = useMemo(() => previa(R, slug), [R, slug]), { eq, nos } = P;
  const next = (db.calendar || []).find(c => new Date(c.date) > new Date() && equipPerNom(R, c.opponent)?.slug === slug), q = next && quan(next.date);
  const pj = eq.pj || 1, G = eq.golejadors || [], perSlug = Object.fromEntries(R.equips.map(e => [e.slug, e]));
  const pc = (v, t) => Math.round((v / (t || 1)) * 100), maxT = Math.max(1, ...P.trams.flatMap(t => [t.fa, t.rep]));
  const claus = [
    P.tot.rep > 4 && <>Encaixen més entre el minut <b className="text-gold">{nomTram(P.fluix)}</b>: {pc(P.trams[P.fluix].rep, P.tot.rep)} de cada 100 gols els reben allà.</>,
    P.tot.fa > 4 && <>Quan més marquen: <b className="text-gold">{P.trams.map((t, i) => t.fa === P.trams[P.fort].fa ? nomTram(i) : null).filter(Boolean).join(' i ')}</b>.</>,
    G[0] && <><b className="text-gold">{G[0].nom}</b> fa {pc(G[0].gols, eq.gf)} de cada 100 gols seus{G[1] ? `; amb ${G[1].nom}, ${pc(G[0].gols + G[1].gols, eq.gf)}` : ''}.</>,
  ].filter(Boolean);
  return (
    <div>
      <Tornar to="/rivals">Rivals</Tornar>
      <section className="fosc franja mt-1 rounded-2xl px-4 md:px-10 py-4 md:py-9">
        <div className="relative flex items-center gap-4 md:gap-10"><Escut equip={eq} size={80} className="md:!w-[190px] md:!h-[190px]"/>
          <div><p className="text-[15px]">{q ? <><b className="text-gold">{q.falta}</b>, {q.dia} {q.num} {q.mes} a les {q.hora}</> : `${ordinal(eq.pos)} de la lliga`}</p>
            <h1 className="font-display font-black uppercase text-[2.2rem] md:text-7xl leading-[0.9] mt-0.5 text-balance">{eq.nom}</h1>
            <p className="mt-1 text-[15px]">{q && `${ordinal(eq.pos)}, `}{eq.pts} punts en {eq.pj} partits <Forma forma={eq.forma} className="ml-2 text-[1.1rem]"/></p></div></div>
      </section>

      <div className="grid md:grid-cols-2 gap-x-14 gap-y-2.5 md:gap-4 mt-2.5 items-start">
        {claus.length > 0 && <section className="targeta"><H2>Què sabem d'ells</H2><ul className="text-[15px] leading-snug">{claus.map((c, i) => <li key={i} className="py-2 border-t border-ratlla">{c}</li>)}</ul></section>}
        <section className="targeta"><H2>Contra nosaltres</H2>
          {P.cara.length ? <ul>{P.cara.map(p => { const x = vist(p, nos.slug), m = db.matches.find(y => y.jornada === `Jornada ${p.jornada}`); const T = m ? 'button' : 'div'; return (
            <li key={p.id}><T {...(m ? { type: 'button', onClick: () => goTo('/partit/' + m.id) } : {})} className="w-full py-3 border-t border-ratlla flex items-center gap-5 text-left"><span className={`font-display font-black text-4xl leading-none tabular-nums ${COLOR_R[x.r]}`}>{x.m}–{x.s}</span><span className="flex-1"><b>{PARAULA[x.r]}</b><span className="block text-sorra">Jornada {p.jornada}</span></span>{m && <ChevronRight className="w-5 h-5 text-pols"/>}</T></li>); })}</ul>
            : <p className="py-2 border-t border-ratlla text-sorra text-[15px]">Encara no hi hem jugat.</p>}</section>

        {P.tot.fa + P.tot.rep > 8 && <section className="targeta md:col-span-2"><H2>Quan marquen i quan encaixen</H2>
          <div className="flex gap-5 text-sorra mb-5"><span className="flex items-center gap-2"><i className="w-3 h-3 bg-garnet rounded-sm"/>Marquen</span><span className="flex items-center gap-2"><i className="w-3 h-3 bg-verd rounded-sm"/>Encaixen</span></div>
          <div className="grid grid-cols-5 gap-2 md:gap-6">{P.trams.map((t, i) => <div key={i}>
            <div className="h-28 md:h-40 flex items-end gap-1 md:gap-2 border-b border-crema/30">{[['fa', 'bg-garnet'], ['rep', 'bg-verd']].map(([k, c]) => <div key={k} className="flex-1 flex flex-col justify-end text-center h-full"><span className="font-display font-bold text-[1.1rem] tabular-nums leading-none mb-1">{t[k]}</span><span className={`${c} rounded-t-sm`} style={{ height: `${(t[k] / maxT) * 78}%` }}/></div>)}</div>
            <p className="text-center text-sm md:text-base text-sorra mt-2 tabular-nums">{nomTram(i)}'</p></div>)}</div></section>}

        <section className="targeta"><H2>Qui marca</H2>{G.length ? <ol>{G.map(g => (
          <li key={g.nom} className="grid grid-cols-[1fr_auto] items-center min-h-[44px] border-t border-ratlla"><span className="font-semibold text-[15px]">{g.nom}<span className="text-pols font-normal"> en {g.partits} {g.partits === 1 ? 'partit' : 'partits'}</span></span><b className="font-display text-[1.45rem] tabular-nums">{g.gols}</b></li>))}</ol> : <p className="text-sorra">Sense gols a les actes.</p>}
          <p className="text-sorra mt-4">Fan {coma(eq.gf / pj)} gols per partit i n'encaixen {coma(eq.gc / pj)}.</p></section>
        <section className="targeta"><H2>Els seus partits</H2><ul>{[...P.jugats].reverse().map(p => { const altre = perSlug[p.a === slug ? p.b : p.a], x = vist(p, slug); return (
          <li key={p.id}><button type="button" onClick={() => goTo(altre.nosaltres ? '/classificacio' : '/rivals/' + altre.slug)} className="w-full min-h-[44px] border-t border-ratlla grid grid-cols-[2.5rem_2rem_minmax(0,1fr)_auto] items-center gap-2 text-left hover:bg-ink-850">
            <span className="text-pols">J{p.jornada}</span><Escut equip={altre} size={26}/><span className={`truncate font-semibold ${altre.nosaltres ? 'text-gold' : ''}`}>{altre.nom}</span><b className={`font-display text-xl tabular-nums ${x.r === 'D' ? 'text-pols' : ''}`}>{x.m}–{x.s}</b></button></li>); })}</ul></section>
      </div>
    </div>
  );
}
